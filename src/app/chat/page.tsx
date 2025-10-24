'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

interface User {
  userId: number;
  name: string;
  email: string;
}

interface Message {
  id: number;
  tempId?: string; // Temporary ID for messages not yet flushed to DB
  senderId: number;
  receiverId: number;
  content: string;
  sentAt: string;
  isRead: boolean;
  deliveredAt?: string;
}

interface ChatPermission {
  id: number;
  senderId: number;
  receiverId: number;
  allowed: boolean;
}

export default function ChatPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState('');
  const [chatPermissions, setChatPermissions] = useState<ChatPermission[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const stompClientRef = useRef<Client | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Generate or retrieve browser session ID
  useEffect(() => {
    let browserSessionId = sessionStorage.getItem('chat_session_id');
    
    if (!browserSessionId) {
      // Generate unique session ID: timestamp + random + userId
      browserSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('chat_session_id', browserSessionId);
      console.log('🆔 New session ID generated:', browserSessionId);
    } else {
      console.log('🆔 Existing session ID retrieved:', browserSessionId);
    }
    
    setSessionId(browserSessionId);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    // Get current user ID from token
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userId = payload.userId;
    setCurrentUserId(userId);

    fetchPublicUsers();
    fetchChatPermissions(userId);
    
    // Auto-select user if coming from notification
    const userIdParam = searchParams.get('userId');
    if (userIdParam) {
      const userIdFromParam = parseInt(userIdParam);
      // Wait for users to load, then select
      setTimeout(() => {
        const user = users.find(u => u.userId === userIdFromParam);
        if (user) {
          handleSelectUser(user);
        }
      }, 500);
    }
  }, [router, searchParams]);

  // WebSocket connection for real-time messages
  useEffect(() => {
    if (!currentUserId) return;

    const socket = new SockJS('http://localhost:8080/ws/chat');
    const client = new Client({
      webSocketFactory: () => socket as any,
      debug: (str) => console.log('STOMP:', str),
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('✅ WebSocket Connected');
        
        // Subscribe to incoming messages
        client.subscribe(`/topic/messages/${currentUserId}`, (message) => {
          const newMsg: Message = JSON.parse(message.body);
          console.log('📨 Received message:', newMsg);
          
          // Add message to the list
          setMessages(prev => {
            // Avoid duplicates - check by ID first, then by content + timestamp
            const isDuplicate = prev.some(m => 
              (m.id && newMsg.id && m.id === newMsg.id) ||
              (m.tempId && newMsg.tempId && m.tempId === newMsg.tempId) ||
              (m.senderId === newMsg.senderId && 
               m.receiverId === newMsg.receiverId && 
               m.content === newMsg.content &&
               Math.abs(new Date(m.sentAt).getTime() - new Date(newMsg.sentAt).getTime()) < 1000)
            );
            
            if (isDuplicate) {
              console.log('⏭️ Skipping duplicate message');
              return prev;
            }
            
            console.log('✅ Adding new message to list');
            return [...prev, newMsg];
          });

          // Mark as delivered/read ONLY if message has real DB ID (not tempId)
          if (newMsg.id && newMsg.id > 0) {
            // Mark as delivered if not from current user
            if (newMsg.senderId !== currentUserId) {
              markAsDelivered(newMsg.id);
            }

            // Auto-mark as read if chat is open with sender
            if (selectedUser && newMsg.senderId === selectedUser.userId) {
              markAsRead(newMsg.id);
            }
          }
        });
      },
      onStompError: (frame) => {
        console.error('❌ STOMP error:', frame);
      }
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
    };
  }, [currentUserId]); // ✅ Fixed: Removed selectedUser from deps

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchPublicUsers = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get('http://localhost:8080/api/profile/public', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch users');
    }
  };

  const fetchChatPermissions = async (userId: number) => {
    const token = localStorage.getItem('token');
    try {
      console.log('🔍 Fetching chat permissions for user:', userId);
      const response = await axios.get(`http://localhost:8080/api/chat/permissions/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('📋 Chat permissions response:', response.data);
      
      if (response.data.success) {
        console.log('✅ Permissions loaded:', response.data.data);
        setChatPermissions(response.data.data);
      }
    } catch (err: any) {
      console.error('❌ Failed to fetch chat permissions:', err);
      console.error('Error response:', err.response?.data);
    }
  };

  const isChatAllowed = (userId: number): boolean => {
    if (!currentUserId) {
      return false;
    }
    
    // Check if there's an approved permission in either direction
    const permission = chatPermissions.find(p => 
      (p.senderId === currentUserId && p.receiverId === userId && p.allowed) ||
      (p.senderId === userId && p.receiverId === currentUserId && p.allowed)
    );
    
    return !!permission;
  };

  const handleSelectUser = async (user: User) => {
    setSelectedUser(user);
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.get(`http://localhost:8080/api/chat/history/${currentUserId}/${user.userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setMessages(response.data.data);
        
        // Mark all unread messages from this user as read
        const unreadMessages = response.data.data.filter(
          (msg: Message) => msg.senderId === user.userId && !msg.isRead
        );
        unreadMessages.forEach((msg: Message) => markAsRead(msg.id));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch chat history');
    }
  };

  const markAsDelivered = async (messageId: number) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`http://localhost:8080/api/chat/delivered/${messageId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update local state
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, deliveredAt: new Date().toISOString() } : msg
      ));
    } catch (err) {
      console.error('Failed to mark message as delivered:', err);
    }
  };

  const markAsRead = async (messageId: number) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`http://localhost:8080/api/chat/read/${messageId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update local state
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, isRead: true, deliveredAt: msg.deliveredAt || new Date().toISOString() } : msg
      ));
    } catch (err) {
      console.error('Failed to mark message as read:', err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !newMessage.trim()) return;

    const token = localStorage.getItem('token');
    const messageContent = newMessage;
    
    // Clear input immediately for better UX
    setNewMessage('');
    
    try {
      const response = await axios.post('http://localhost:8080/api/chat/send', {
        receiverId: selectedUser.userId,
        content: messageContent,
        messageType: 'TEXT',
        sessionId: sessionId  // Include browser session ID
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Message will arrive via WebSocket, no need to manually add here
      console.log('✅ Message sent successfully with session ID:', sessionId);
    } catch (err: any) {
      console.error('Error sending message:', err.response?.data);
      const errorMessage = err.response?.data?.message || err.response?.data?.error || 'Failed to send message';
      setError(errorMessage);
      // Restore message on error
      setNewMessage(messageContent);
    }
  };

  const handleRequestChat = async (userId: number) => {
    const token = localStorage.getItem('token');
    const payload = { receiverId: userId };
    
    try {
      const response = await axios.post('http://localhost:8080/api/chat/request', payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data.success) {
        alert('Chat request sent successfully!');
      } else {
        alert(response.data.message);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send chat request');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="flex h-[600px]">
            {/* Users Sidebar */}
            <div className="w-1/3 border-r bg-gray-50 overflow-y-auto">
              <div className="p-4 border-b bg-white">
                <h2 className="text-xl font-bold">Users</h2>
                <button 
                  onClick={() => router.push('/profile')}
                  className="mt-2 text-blue-600 hover:underline text-sm"
                >
                  ← Back to Profile
                </button>
              </div>
              {error && <p className="text-red-600 p-4">{error}</p>}
              <div className="p-2">
                {users.map((user) => (
                  <div
                    key={user.userId}
                    className={`p-3 mb-2 rounded cursor-pointer transition ${
                      selectedUser?.userId === user.userId ? 'bg-blue-100' : 'hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div onClick={() => handleSelectUser(user)}>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                      </div>
                      {isChatAllowed(user.userId) ? (
                        <button
                          onClick={() => handleSelectUser(user)}
                          className="text-xs bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
                        >
                          Chat
                        </button>
                      ) : (
                        <button
                          onClick={() => handleRequestChat(user.userId)}
                          className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                        >
                          Request
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              {selectedUser ? (
                <>
                  <div className="p-4 border-b bg-white">
                    <h2 className="text-xl font-bold">{selectedUser.name}</h2>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
                    {messages.map((msg) => (
                      <div
                        key={msg.id || msg.tempId}
                        className={`mb-3 ${msg.senderId === currentUserId ? 'text-right' : 'text-left'}`}
                      >
                        <div
                          className={`inline-block p-3 rounded-lg ${
                            msg.senderId === currentUserId ? 'bg-blue-500 text-white' : 'bg-gray-200'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500 mt-1 justify-end">
                          <span>{new Date(msg.sentAt).toLocaleTimeString()}</span>
                          {msg.senderId === currentUserId && (
                            <span className="ml-1">
                              {msg.isRead ? (
                                // Double tick - Blue (Read)
                                <span className="text-blue-400">✓✓</span>
                              ) : msg.deliveredAt ? (
                                // Double tick - Gray (Delivered)
                                <span className="text-gray-400">✓✓</span>
                              ) : (
                                // Single tick - Gray (Sent)
                                <span className="text-gray-400">✓</span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                  <form onSubmit={handleSendMessage} className="p-4 border-t bg-white">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1 p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type a message..."
                      />
                      <button
                        type="submit"
                        className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 transition"
                      >
                        Send
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  Select a user to start chatting
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
