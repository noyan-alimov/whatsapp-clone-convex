# WhatsApp Clone with Convex and Clerk

A real-time chat application built with Convex, React, and Clerk authentication that mimics WhatsApp's core functionality.

## Features

- 🔐 **Authentication**: Secure user authentication with Clerk
- 💬 **Real-time Messaging**: Instant message delivery with Convex subscriptions
- 👥 **User-to-User Chat**: Start conversations with other users
- 🔍 **User Search**: Find and connect with other users
- 📱 **Responsive Design**: WhatsApp-like UI that works on all devices
- ⚡ **Real-time Updates**: Messages appear instantly without page refresh

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Convex (real-time database and functions)
- **Authentication**: Clerk
- **Styling**: Tailwind CSS with WhatsApp-inspired design

## Getting Started

### Prerequisites

- Node.js 18+ 
- A Convex account
- A Clerk account

### 1. Clone and Install Dependencies

```bash
git clone <your-repo>
cd whatsapp-clone-convex
npm install
```

### 2. Set Up Convex

```bash
npx convex dev
```

This will:
- Create a new Convex project if you don't have one
- Generate your `convex/_generated` files
- Start the development server
- Give you a deployment URL (save this!)

### 3. Set Up Clerk Authentication

1. Go to [clerk.com](https://clerk.com) and create an account
2. Create a new application
3. Copy your publishable key from the dashboard
4. In Clerk dashboard, go to "JWT Templates" and create a new template named "convex"
5. Copy the issuer URL from the template

### 4. Environment Variables

Create a `.env.local` file in your project root:

```bash
# Clerk Authentication
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here

# Convex Backend (from step 2)
VITE_CONVEX_URL=your_convex_url_here

# Clerk JWT Configuration (for Convex)
CLERK_JWT_ISSUER_DOMAIN=your_clerk_jwt_issuer_domain_here
```

### 5. Configure Convex Authentication

1. Go to your Convex dashboard
2. Navigate to "Settings" > "Environment Variables"
3. Add `CLERK_JWT_ISSUER_DOMAIN` with the value from your Clerk JWT template

### 6. Start the Development Server

```bash
npm run dev
```

This will start both the frontend and Convex backend simultaneously.

## Usage

1. **Sign Up/In**: Use the authentication buttons to create an account or sign in
2. **Start a Chat**: Click the "+" button to search for users and start a conversation
3. **Send Messages**: Type in the message input and press Enter or click Send
4. **Real-time Updates**: Messages appear instantly for all participants

## Project Structure

```
├── convex/                 # Convex backend
│   ├── schema.ts          # Database schema (users, conversations, messages)
│   ├── myFunctions.ts     # API functions (queries, mutations)
│   ├── auth.config.ts     # Clerk authentication configuration
│   └── _generated/        # Auto-generated Convex files
├── src/                   # React frontend
│   ├── App.tsx           # Main chat application
│   ├── main.tsx          # App entry point with providers
│   └── index.css         # Tailwind CSS styles
└── package.json          # Dependencies and scripts
```

## Key Components

- **ChatApp**: Main application container
- **SidebarHeader**: User profile and new chat button
- **ConversationList**: List of all user conversations
- **ChatWindow**: Active conversation with messages and input
- **UserSearchModal**: Modal for finding and starting new conversations

## Database Schema

- **Users**: Store user information from Clerk
- **Conversations**: Chat conversations (1-on-1 or group)
- **Messages**: Individual messages with sender, content, and timestamp
- **ConversationParticipants**: Join table for users and conversations

## Real-time Features

The app uses Convex's real-time subscriptions to automatically update:
- New messages appearing instantly
- Conversation list updates when new chats are created
- User presence and last seen timestamps

## Deployment

1. **Deploy Convex**: Your backend is already deployed when you run `npx convex dev`
2. **Deploy Frontend**: Use any static hosting service (Vercel, Netlify, etc.)
3. **Environment Variables**: Make sure to set the same environment variables in your hosting platform

## Learn More

- [Convex Documentation](https://docs.convex.dev)
- [Clerk Documentation](https://clerk.com/docs)
- [Convex + Clerk Integration](https://docs.convex.dev/auth/clerk)
- [Tailwind CSS](https://tailwindcss.com)

## Contributing

Feel free to submit issues and enhancement requests!