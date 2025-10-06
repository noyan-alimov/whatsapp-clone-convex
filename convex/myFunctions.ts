import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// User management functions
export const getCurrentUser = query({
  args: {},
  returns: v.union(
    v.object({
      _id: v.id("users"),
      _creationTime: v.float64(),
      clerkId: v.string(),
      name: v.string(),
      email: v.string(),
      imageUrl: v.optional(v.string()),
      lastSeen: v.optional(v.float64()),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    return user;
  },
});

export const createOrUpdateUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existingUser) {
      await ctx.db.patch(existingUser._id, {
        name: args.name,
        email: args.email,
        imageUrl: args.imageUrl,
        lastSeen: Date.now(),
      });
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name: args.name,
      email: args.email,
      imageUrl: args.imageUrl,
      lastSeen: Date.now(),
    });
  },
});

// Conversation functions
export const getConversations = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("conversations"),
      title: v.optional(v.string()),
      isGroup: v.boolean(),
      lastMessageAt: v.number(),
      participants: v.array(
        v.object({
          _id: v.id("users"),
          name: v.string(),
          imageUrl: v.optional(v.string()),
        })
      ),
      lastMessage: v.optional(
        v.object({
          content: v.string(),
          senderId: v.id("users"),
          _creationTime: v.number(),
        })
      ),
    })
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return [];

    const userConversations = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const conversations = await Promise.all(
      userConversations.map(async (participant) => {
        const conversation = await ctx.db.get(participant.conversationId);
        if (!conversation) return null;

        const participants = await ctx.db
          .query("conversationParticipants")
          .withIndex("by_conversation", (q) => q.eq("conversationId", conversation._id))
          .collect();

        const participantDetails = await Promise.all(
          participants.map(async (p) => {
            const userDetail = await ctx.db.get(p.userId);
            return userDetail
              ? {
                  _id: userDetail._id,
                  name: userDetail.name,
                  imageUrl: userDetail.imageUrl,
                }
              : null;
          })
        );

        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q) => q.eq("conversationId", conversation._id))
          .order("desc")
          .first();

        return {
          _id: conversation._id,
          title: conversation.title,
          isGroup: conversation.isGroup,
          lastMessageAt: conversation.lastMessageAt,
          participants: participantDetails.filter((p): p is NonNullable<typeof p> => p !== null),
          lastMessage: lastMessage
            ? {
                content: lastMessage.content,
                senderId: lastMessage.senderId,
                _creationTime: lastMessage._creationTime,
              }
            : undefined,
        };
      })
    );

    return conversations
      .filter((conv): conv is NonNullable<typeof conv> => conv !== null)
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  },
});

export const createConversation = mutation({
  args: {
    participantIds: v.array(v.id("users")),
    title: v.optional(v.string()),
  },
  returns: v.id("conversations"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!currentUser) throw new Error("User not found");

    const allParticipants = [...args.participantIds, currentUser._id];
    const isGroup = allParticipants.length > 2;

    // Check if conversation already exists between these users
    if (!isGroup) {
      const existingConversation = await ctx.db
        .query("conversations")
        .filter((q) => q.eq(q.field("isGroup"), false))
        .collect();

      for (const conv of existingConversation) {
        const participants = await ctx.db
          .query("conversationParticipants")
          .withIndex("by_conversation", (q) => q.eq("conversationId", conv._id))
          .collect();

        const participantIds = participants.map((p) => p.userId);
        if (
          participantIds.length === 2 &&
          participantIds.includes(currentUser._id) &&
          participantIds.includes(args.participantIds[0])
        ) {
          return conv._id;
        }
      }
    }

    const conversationId = await ctx.db.insert("conversations", {
      title: args.title,
      isGroup,
      lastMessageAt: Date.now(),
    });

    await Promise.all(
      allParticipants.map((userId) =>
        ctx.db.insert("conversationParticipants", {
          conversationId,
          userId,
          joinedAt: Date.now(),
        })
      )
    );

    return conversationId;
  },
});

// Message functions
export const getMessages = query({
  args: {
    conversationId: v.id("conversations"),
  },
  returns: v.array(
    v.object({
      _id: v.id("messages"),
      _creationTime: v.number(),
      conversationId: v.id("conversations"),
      senderId: v.id("users"),
      content: v.string(),
      messageType: v.union(v.literal("text"), v.literal("image"), v.literal("file")),
      fileId: v.optional(v.id("_storage")),
      fileName: v.optional(v.string()),
      fileSize: v.optional(v.number()),
      replyTo: v.optional(v.id("messages")),
      editedAt: v.optional(v.number()),
      sender: v.object({
        _id: v.id("users"),
        name: v.string(),
        imageUrl: v.optional(v.string()),
      }),
    })
  ),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return [];

    // Check if user is participant in this conversation
    const participation = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_conversation_and_user", (q) =>
        q.eq("conversationId", args.conversationId).eq("userId", user._id)
      )
      .unique();

    if (!participation) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .order("asc")
      .collect();

    const messagesWithSenders = await Promise.all(
      messages.map(async (message) => {
        const sender = await ctx.db.get(message.senderId);
        if (!sender) return null;
        return {
          ...message,
          sender: {
            _id: sender._id,
            name: sender.name,
            imageUrl: sender.imageUrl,
          },
        };
      })
    );

    return messagesWithSenders.filter((msg): msg is NonNullable<typeof msg> => msg !== null);
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
    messageType: v.union(v.literal("text"), v.literal("image"), v.literal("file")),
    fileId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    replyTo: v.optional(v.id("messages")),
  },
  returns: v.id("messages"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("User not found");

    // Check if user is participant in this conversation
    const participation = await ctx.db
      .query("conversationParticipants")
      .withIndex("by_conversation_and_user", (q) =>
        q.eq("conversationId", args.conversationId).eq("userId", user._id)
      )
      .unique();

    if (!participation) throw new Error("Not a participant in this conversation");

    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: user._id,
      content: args.content,
      messageType: args.messageType,
      fileId: args.fileId,
      fileName: args.fileName,
      fileSize: args.fileSize,
      replyTo: args.replyTo,
    });

    // Update conversation's lastMessageAt
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: Date.now(),
    });

    return messageId;
  },
});

export const editMessage = mutation({
  args: {
    messageId: v.id("messages"),
    content: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("User not found");

    const message = await ctx.db.get(args.messageId);
    if (!message) throw new Error("Message not found");

    if (message.senderId !== user._id) throw new Error("Not authorized to edit this message");

    await ctx.db.patch(args.messageId, {
      content: args.content,
      editedAt: Date.now(),
    });

    return null;
  },
});

// User search function
export const searchUsers = query({
  args: {
    searchTerm: v.string(),
  },
  returns: v.array(
    v.object({
      _id: v.id("users"),
      name: v.string(),
      email: v.string(),
      imageUrl: v.optional(v.string()),
    })
  ),
  handler: async (ctx, args) => {
    if (args.searchTerm.length < 2) return [];

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!currentUser) return [];

    const allUsers = await ctx.db.query("users").collect();
    
    return allUsers
      .filter((user) => {
        if (user._id === currentUser._id) return false;
        return (
          user.name.toLowerCase().includes(args.searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(args.searchTerm.toLowerCase())
        );
      })
      .map((user) => ({
        _id: user._id,
        name: user.name,
        email: user.email,
        imageUrl: user.imageUrl,
      }))
      .slice(0, 10); // Limit to 10 results
  },
});

// Update user's last seen timestamp
export const updateLastSeen = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (user) {
      await ctx.db.patch(user._id, {
        lastSeen: Date.now(),
      });
    }

    return null;
  },
});

// Generate upload URL for images
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    return await ctx.storage.generateUploadUrl();
  },
});

// Get file URL from storage ID
export const getFileUrl = query({
  args: {
    fileId: v.id("_storage"),
  },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.storage.getUrl(args.fileId);
  },
});
