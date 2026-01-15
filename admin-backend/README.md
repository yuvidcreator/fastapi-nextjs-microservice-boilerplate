rbac-admin-panel/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Authentication routes
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── layout.tsx
│   │   ├── (admin)/           # Admin routes (protected)
│   │   │   ├── dashboard/
│   │   │   ├── users/
│   │   │   ├── roles/
│   │   │   ├── permissions/
│   │   │   ├── content/
│   │   │   ├── analytics/
│   │   │   └── layout.tsx
│   │   ├── api/               # API routes (optional for proxy)
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/            # Reusable components
│   │   ├── ui/                # Shadcn components
│   │   ├── layout/            # Layout components
│   │   ├── auth/              # Auth components
│   │   ├── users/             # User management
│   │   ├── roles/             # Role management
│   │   └── permissions/       # Permission management
│   ├── hooks/                 # Custom hooks
│   ├── lib/                   # Utilities & configs
│   ├── services/              # API services
│   ├── types/                 # TypeScript types
│   └── utils/                 # Helper functions
├── public/
├── .env.local                 # Environment variables
└── package.json
