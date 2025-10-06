"use client";

import {
  Authenticated,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/clerk-react";
import { useState, useEffect } from "react";
import { Id } from "../convex/_generated/dataModel";
import { ImageUpload } from "./ImageUpload";

export default function App() {
  return (
    <div className="h-screen bg-gray-50">
      <Authenticated>
        <ChatApp />
      </Authenticated>
      <Unauthenticated>
        <SignInForm />
      </Unauthenticated>
    </div>
  );
}

function SignInForm() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            WhatsApp Clone
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sign in to start chatting
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <SignInButton mode="modal">
            <button className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 cursor-pointer">
              Sign In
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="group relative w-full flex justify-center py-2 px-4 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 cursor-pointer">
              Sign Up
            </button>
          </SignUpButton>
        </div>
      </div>
    </div>
  );
}

function ChatApp() {
  const [selectedConversation, setSelectedConversation] = useState<Id<"conversations"> | null>(null);
  const [showUserSearch, setShowUserSearch] = useState(false);
  
  const { user: clerkUser } = useUser();
  const currentUser = useQuery(api.myFunctions.getCurrentUser);
  const createOrUpdateUser = useMutation(api.myFunctions.createOrUpdateUser);
  const updateLastSeen = useMutation(api.myFunctions.updateLastSeen);

  // Create or update user on first load
  useEffect(() => {
    if (clerkUser && currentUser === null) {
      // User is authenticated with Clerk but doesn't exist in our database yet
      createOrUpdateUser({
        name: clerkUser.fullName || clerkUser.firstName || 'Unknown User',
        email: clerkUser.primaryEmailAddress?.emailAddress || '',
        imageUrl: clerkUser.imageUrl,
      });
    }
  }, [clerkUser, currentUser, createOrUpdateUser]);

  // Update last seen periodically
  useEffect(() => {
    if (currentUser) {
      const interval = setInterval(() => {
        updateLastSeen();
      }, 30000); // Update every 30 seconds

      return () => clearInterval(interval);
    }
  }, [currentUser, updateLastSeen]);

  if (currentUser === undefined) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (currentUser === null) {
    if (clerkUser) {
      // User is authenticated with Clerk but not yet created in our database
      return (
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Setting up your account...</p>
          </div>
        </div>
      );
    } else {
      // User is not authenticated
      return (
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600">Please sign in to continue</p>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
        <SidebarHeader 
          currentUser={currentUser}
          onNewChat={() => setShowUserSearch(true)}
        />
        <ConversationList 
          selectedConversation={selectedConversation}
          onSelectConversation={setSelectedConversation}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <ChatWindow 
            conversationId={selectedConversation}
            currentUser={currentUser}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">WhatsApp Web</h3>
              <p className="text-gray-500">Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {/* User Search Modal */}
      {showUserSearch && (
        <UserSearchModal 
          onClose={() => setShowUserSearch(false)}
          onSelectUser={() => {
            // Conversation creation is handled in the modal
            setShowUserSearch(false);
          }}
        />
      )}
    </div>
  );
}

function SidebarHeader({ 
  currentUser, 
  onNewChat 
}: { 
  currentUser: any; 
  onNewChat: () => void; 
}) {
  return (
    <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        {currentUser.imageUrl ? (
          <img 
            src={currentUser.imageUrl} 
            alt={currentUser.name}
            className="w-10 h-10 rounded-full"
          />
        ) : (
          <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-white font-medium">
              {currentUser.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        <span className="font-medium text-gray-900">{currentUser.name}</span>
      </div>
      <div className="flex items-center space-x-2">
        <button
          onClick={onNewChat}
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-full cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </button>
        <UserButton />
      </div>
    </div>
  );
}

function ConversationList({ 
  selectedConversation, 
  onSelectConversation 
}: { 
  selectedConversation: Id<"conversations"> | null; 
  onSelectConversation: (id: Id<"conversations">) => void; 
}) {
  const conversations = useQuery(api.myFunctions.getConversations);

  if (conversations === undefined) {
    return (
      <div className="flex-1 p-4">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation: any) => (
        <div
          key={conversation._id}
          onClick={() => onSelectConversation(conversation._id)}
          className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
            selectedConversation === conversation._id ? 'bg-green-50 border-l-4 border-l-green-500' : ''
          }`}
        >
          <div className="flex items-center space-x-3">
            {conversation.isGroup ? (
              <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            ) : (
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">
                  {conversation.participants.find((p: any) => p._id !== conversation.lastMessage?.senderId)?.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {conversation.title || 
                   (conversation.isGroup 
                     ? `${conversation.participants.length} participants`
                     : conversation.participants.find((p: any) => p._id !== conversation.lastMessage?.senderId)?.name || 'Unknown')}
                </p>
                {conversation.lastMessage && (
                  <p className="text-xs text-gray-500">
                    {new Date(conversation.lastMessage._creationTime).toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                )}
              </div>
              <p className="text-sm text-gray-500 truncate">
                {conversation.lastMessage ? conversation.lastMessage.content : 'No messages yet'}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ChatWindow({ 
  conversationId, 
  currentUser 
}: { 
  conversationId: Id<"conversations">; 
  currentUser: any; 
}) {
  const [messageText, setMessageText] = useState("");
  const [showImageUpload, setShowImageUpload] = useState(false);
  const messages = useQuery(api.myFunctions.getMessages, { conversationId });
  const sendMessage = useMutation(api.myFunctions.sendMessage);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    try {
      await sendMessage({
        conversationId,
        content: messageText.trim(),
        messageType: "text",
      });
      setMessageText("");
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleImageSent = () => {
    setShowImageUpload(false);
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="p-4 bg-white border-b border-gray-200">
        <h2 className="text-lg font-medium text-gray-900">Chat</h2>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages?.map((message: any) => (
          <MessageBubble 
            key={message._id} 
            message={message} 
            currentUser={currentUser} 
          />
        ))}
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200">
        <div className="p-4">
          <form onSubmit={handleSendMessage} className="flex space-x-2">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-gray-900 placeholder-gray-500"
            />
            <button
              type="button"
              onClick={() => setShowImageUpload(!showImageUpload)}
              className="px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              type="submit"
              disabled={!messageText.trim()}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
        
        {showImageUpload && (
          <ImageUpload 
            conversationId={conversationId} 
            onImageSent={handleImageSent} 
          />
        )}
      </div>
    </div>
  );
}

function MessageBubble({ 
  message, 
  currentUser 
}: { 
  message: any; 
  currentUser: any; 
}) {
  const imageUrl = useQuery(api.myFunctions.getFileUrl, 
    message.fileId ? { fileId: message.fileId } : "skip"
  );
  const [imageError, setImageError] = useState(false);

  const isOwnMessage = message.senderId === currentUser._id;

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isOwnMessage
            ? 'bg-green-500 text-white'
            : 'bg-gray-200 text-gray-900'
        }`}
      >
        {message.messageType === 'image' ? (
          <div className="space-y-2">
            {imageUrl && !imageError ? (
              <div className="relative">
                <img
                  src={imageUrl}
                  alt={message.fileName || 'Image'}
                  className="max-w-full h-auto rounded-lg cursor-pointer"
                  style={{ maxHeight: '300px' }}
                  onError={() => setImageError(true)}
                  onClick={() => window.open(imageUrl, '_blank')}
                />
                <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                  Click to view full size
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center p-8 bg-gray-100 rounded-lg">
                <div className="text-center">
                  <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-gray-500">Loading image...</p>
                </div>
              </div>
            )}
            {message.fileName && (
              <p className="text-xs opacity-75">
                📎 {message.fileName}
                {message.fileSize && ` (${formatFileSize(message.fileSize)})`}
              </p>
            )}
            {message.content && message.content !== message.fileName && (
              <p className="text-sm">{message.content}</p>
            )}
          </div>
        ) : (
          <p className="text-sm">{message.content}</p>
        )}
        <p className={`text-xs mt-1 ${
          isOwnMessage ? 'text-green-100' : 'text-gray-500'
        }`}>
          {new Date(message._creationTime).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </p>
      </div>
    </div>
  );
}

function UserSearchModal({ 
  onClose, 
  onSelectUser 
}: { 
  onClose: () => void; 
  onSelectUser: (userId: Id<"users">) => void; 
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const searchResults = useQuery(api.myFunctions.searchUsers, { searchTerm });
  const createConversation = useMutation(api.myFunctions.createConversation);

  const handleSelectUser = async (userId: Id<"users">) => {
    try {
      await createConversation({ participantIds: [userId] });
      onSelectUser(userId);
    } catch (error) {
      console.error("Failed to create conversation:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md mx-4">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">New Chat</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-4">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search users..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-gray-900 placeholder-gray-500"
          />
        </div>

        <div className="max-h-64 overflow-y-auto">
          {searchResults?.map((user) => (
            <div
              key={user._id}
              onClick={() => handleSelectUser(user._id)}
              className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 flex items-center space-x-3"
            >
              {user.imageUrl ? (
                <img 
                  src={user.imageUrl} 
                  alt={user.name}
                  className="w-10 h-10 rounded-full"
                />
              ) : (
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                <p className="font-medium text-gray-900">{user.name}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
