# WhatsApp Clone with Image Upload

A real-time chat application built with React, Convex, and Clerk authentication, featuring image sharing capabilities.

## Features

### Core Chat Features
- Real-time messaging
- User authentication with Clerk
- Conversation management
- User search and chat creation

### Image Upload Features ✨
- **Drag & Drop Support**: Drag images directly into the chat
- **File Upload**: Click to select images from your device
- **Image Preview**: See a preview before sending
- **File Validation**: Automatic validation for image files and size limits (10MB max)
- **Click to View Full Size**: Click on images to view them in full resolution
- **File Information**: Shows filename and file size
- **Loading States**: Proper loading indicators while images upload
- **Error Handling**: Graceful error handling for failed uploads

## Technical Implementation

### Backend (Convex)
- **File Storage**: Uses Convex's built-in file storage system
- **Database Schema**: Extended messages table to support file metadata
- **Upload URLs**: Secure upload URL generation for file uploads
- **File Retrieval**: Optimized file URL retrieval for display

### Frontend (React)
- **ImageUpload Component**: Dedicated component for image upload functionality
- **MessageBubble Component**: Enhanced to display both text and image messages
- **Drag & Drop**: Native HTML5 drag and drop API integration
- **File Validation**: Client-side validation for file types and sizes
- **Responsive Design**: Mobile-friendly image display and upload interface

## Usage

1. **Start a conversation** with another user
2. **Click the image icon** in the message input area
3. **Select an image** from your device or **drag and drop** an image
4. **Preview the image** before sending
5. **Click Send** to share the image
6. **Click on images** in the chat to view them in full size

## File Structure

```
src/
├── App.tsx              # Main application with chat interface
├── ImageUpload.tsx      # Image upload component
└── ...

convex/
├── schema.ts            # Database schema with file support
├── myFunctions.ts       # Backend functions including file operations
└── ...
```

## Technologies Used

- **Frontend**: React, TypeScript, Tailwind CSS
- **Backend**: Convex (real-time database and file storage)
- **Authentication**: Clerk
- **File Storage**: Convex File Storage
- **Build Tool**: Vite

## Getting Started

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Start the development server:
   ```bash
   pnpm dev
   ```

3. Open your browser and start chatting with image sharing!

## File Upload Limits

- **File Types**: Images only (JPEG, PNG, GIF, WebP, etc.)
- **File Size**: Maximum 10MB per image
- **Storage**: Files are stored securely in Convex's file storage system
- **URLs**: Signed URLs are generated for secure file access

