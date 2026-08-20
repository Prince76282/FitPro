# FitVerse - Gym & Fitness Management App

This is a comprehensive Expo + React Native application for gym and fitness management with diet tracking, progress monitoring, and AI-powered suggestions.

## Features

### User Authentication

- Email/password login and signup
- Role-based access (Member, Trainer, Owner, Admin)
- Password reset functionality
- Persistent session management

### Dashboard

- Quick overview of daily metrics
- Calorie tracking with visual progress
- Weight progress summary
- Quick action buttons

### Diet Tracking

- Log meals with macro tracking
- Daily nutrition summary
- Calorie goal management
- Meal history

### Progress Tracking

- Weight logging
- Progress statistics
- Weight change analysis
- Weekly averages

### AI Suggestions

- AI-powered food recommendations
- Workout suggestions based on experience
- Food image recognition

### Gym Management (Role-based)

- **Owner**: Manage members, trainers, set fees
- **Trainer**: View assigned members
- **Member**: View gym info, manage fees

## Project Structure

```
my-expo-app/
├── app/
│   ├── (auth)/              # Authentication screens
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/              # Main app screens
│   │   ├── _layout.tsx
│   │   ├── index.tsx        # Dashboard
│   │   ├── diet.tsx
│   │   ├── progress.tsx
│   │   ├── workout.tsx
│   │   ├── ai-suggest.tsx
│   │   ├── profile.tsx
│   │   └── gym/
│   ├── (modals)/            # Modal screens
│   │   ├── add-meal.tsx
│   │   ├── add-progress.tsx
│   │   └── ai-result-modal.tsx
│   ├── _layout.tsx          # Root layout with auth guard
│   └── index.tsx            # Entry point
├── components/
│   ├── common/              # Reusable components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   └── Input.tsx
│   ├── diet/                # Diet components
│   ├── progress/            # Progress components
│   ├── ai/                  # AI components
│   ├── gym/                 # Gym components
│   └── navigation/          # Navigation components
├── hooks/                   # Custom React hooks
│   ├── useAuth.ts
│   ├── useDiet.ts
│   ├── useProgress.ts
│   └── useGym.ts
├── services/                # API services
│   ├── apiClient.ts         # Axios instance with auth
│   ├── authService.ts
│   ├── dietService.ts
│   ├── progressService.ts
│   ├── aiService.ts
│   └── gymService.ts
├── store/                   # Zustand state stores
│   ├── authStore.ts
│   ├── dietStore.ts
│   ├── progressStore.ts
│   └── gymStore.ts
├── types/                   # TypeScript interfaces
│   ├── user.ts
│   ├── diet.ts
│   ├── progress.ts
│   └── gym.ts
├── utils/                   # Helper functions
│   └── helpers.ts
├── constants/               # App constants
│   └── index.ts
└── ... (config files)
```

## Installation

1. Install dependencies:

```bash
npm install
# or
yarn install
```

2. Copy environment configuration:

```bash
cp .env.example .env.local
```

3. Update `.env.local` with your API endpoint

4. Start the app:

```bash
npm start
# or
yarn expo start
```

## Configuration

### API Endpoint

Update `constants/index.ts` with your backend API URL:

```typescript
export const API_CONFIG = {
  BASE_URL: 'YOUR_API_URL',
  TIMEOUT: 10000,
};
```

### Zustand Stores

The app uses Zustand for state management. Each feature area has its own store:

- `authStore` - User authentication and session
- `dietStore` - Meal and nutrition data
- `progressStore` - Weight tracking and stats
- `gymStore` - Gym members and trainers

### Custom Hooks

Common hooks for accessing store data:

```typescript
import { useAuth, useDiet, useProgress, useGym } from '../hooks';

const { user, isAuthenticated } = useAuth();
const { meals, addMeal } = useDiet();
const { entries, stats } = useProgress();
const { members, trainers } = useGym();
```

## API Integration

Services are centralized in `/services` folder:

- All API calls use axios with automatic auth token injection
- Requests to API endpoints require valid JWT token
- 401 responses automatically clear auth state

### Making API Calls

```typescript
import { dietService } from '../services';

const meals = await dietService.getMealsByDate('2024-04-13');
const meal = await dietService.addMeal(mealData);
```

## Authentication Flow

1. User navigates to login
2. Credentials validated via backend
3. JWT token stored in AsyncStorage
4. Token automatically added to all API requests
5. On logout, token and user data cleared
6. App redirects to login screen

## Development Scripts

```bash
# Start development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on web
npm run web

# Lint code
npm run lint

# Format code
npm run format

# Type checking
npx tsc --noEmit
```

## Environment Variables

Create a `.env.local` file:

```
EXPO_PUBLIC_API_URL=http://your-api-url/api
```

## Key Dependencies

- **expo** - React Native framework
- **expo-router** - File-based routing
- **zustand** - State management
- **axios** - HTTP client
- **react-native-safe-area-context** - Safe area handling
- **nativewind** - Tailwind CSS for React Native

## Future Enhancements

- [ ] Photo uploads for progress tracking
- [ ] Real-time notifications
- [ ] Social features (friends, challenges)
- [ ] Advanced analytics
- [ ] Integration with fitness trackers
- [ ] Offline support
- [ ] Dark mode
- [ ] Multi-language support

## Troubleshooting

### App not loading

1. Clear cache: `npx expo start --clear`
2. Delete node_modules: `rm -rf node_modules && npm install`
3. Check API endpoint in constants

### Auth not persisting

1. Check AsyncStorage permissions
2. Verify token is being saved on login
3. Check browser storage in console

### API errors

1. Verify backend is running
2. Check API URL in constants
3. Verify auth token in AsyncStorage
4. Check network connectivity

## Notes

- All UI components use NativeWind (Tailwind CSS)
- TypeScript for full type safety
- Responsive design for all screen sizes
- Error handling and loading states included
- Axios interceptors handle auth automatically
