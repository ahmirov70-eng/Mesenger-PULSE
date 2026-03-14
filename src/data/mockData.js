export const CURRENT_USER = {
    id: 'me',
    name: 'Alex Doe',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop',
    status: 'Available',
    phone: '+1 234 567 8900',
    bio: 'Living the dream ✨',
};

export const CHATS = [];

export const STATUSES = [
    {
        id: 1,
        user: {
            name: 'My Status',
            avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop',
        },
        timestamp: 'Just now',
        viewed: false,
        isMe: true,
    }
];

// Per-chat message data
export const CHAT_MESSAGES = {};

export const CALL_HISTORY = [];

// Legacy export for backward compatibility
export const MESSAGES = [];
