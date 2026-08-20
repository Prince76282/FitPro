# Setup Guide for FitVerse Gym App

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:

- Expo and Expo Router for app framework
- Zustand for state management
- Axios for API calls
- React Native Safe Area Context
- NativeWind for styling
- AsyncStorage for persistence

### 2. Configure Environment

Create `.env.local` from the example:

```bash
cp .env.example .env.local
```

Edit `.env.local` and update the API URL:

```
EXPO_PUBLIC_API_URL=http://your-backend-url/api
```

### 3. Start the App

```bash
npm start
```

Then choose your platform:

- Press `i` for iOS (macOS only)
- Press `a` for Android
- Press `w` for web

## Project Architecture

### Authentication Layer

- **File**: `services/authService.ts`
- **Store**: `store/authStore.ts`
- **Hook**: `hooks/useAuth.ts`
- **Flow**: Login → Token saved → Auto-injected in requests

### API Integration

- **Client**: `services/apiClient.ts` (Axios with auth interceptor)
- **Services**: Specialized services for each feature
  - `authService` - User auth
  - `dietService` - Meals and nutrition
  - `progressService` - Weight tracking
  - `gymService` - Member/trainer management
  - `aiService` - AI recommendations

### State Management

- **Tool**: Zustand
- **Stores**:
  - `authStore` - User session
  - `dietStore` - Diet data
  - `progressStore` - Progress data
  - `gymStore` - Gym data

Each store has:

- State (data)
- Actions (methods to modify state)
- Error handling
- Loading states

### Navigation

- **Router**: Expo Router (file-based)
- **Auth Guard**: Root layout handles conditional rendering
- **Screens**:
  - `(auth)` - Login, signup, forgot password
  - `(tabs)` - Main app (dashboard, diet, progress, etc.)
  - `(modals)` - Modal overlays

## Feature Development Guide

### Adding a New Feature

1. **Create TypeScript Types** (`types/`)

```typescript
// types/newfeature.ts
export interface NewFeatureItem {
  id: string;
  name: string;
  // ... more fields
}
```

2. **Create API Service** (`services/`)

```typescript
// services/newfeatureService.ts
import apiClient from './apiClient';

export const newfeatureService = {
  async getItems(): Promise<NewFeatureItem[]> {
    // API call
  },
  // ... more methods
};
```

3. **Create Zustand Store** (`store/`)

```typescript
// store/newfeatureStore.ts
import { create } from 'zustand';

export const useNewFeatureStore = create((set) => ({
  items: [],
  isLoading: false,
  error: null,
  // ... actions
}));
```

4. **Create Custom Hook** (`hooks/`)

```typescript
// hooks/useNewFeature.ts
import { useNewFeatureStore } from '../store';

export const useNewFeature = () => {
  const store = useNewFeatureStore();

  return {
    items: store.items,
    // ... expose store methods
  };
};
```

5. **Create Screen** (`app/(tabs)/`)

```typescript
// app/(tabs)/newfeature.tsx
import { useNewFeature } from '../../hooks';

export default function NewFeatureScreen() {
  const { items, isLoading } = useNewFeature();

  return (
    // UI...
  );
}
```

6. **Add to Tab Navigation** (`app/(tabs)/_layout.tsx`)

```typescript
<Tabs.Screen
  name="newfeature"
  options={{
    title: 'New Feature',
    tabBarIcon: ({ color }) => <TabBarIcon name="icon-name" color={color} />,
  }}
/>
```

## API Response Handling

### Standard API Call Pattern

```typescript
import { dietService } from '../services';

const { fetchMeals, meals, isLoading, error } = useDiet();

useEffect(() => {
  loadMeals();
}, []);

const loadMeals = async () => {
  try {
    await fetchMeals(date);
    // Data automatically updated in store
  } catch (error) {
    // Error automatically set in store
    console.error(error);
  }
};
```

### Error Handling

Errors are automatically caught and stored in each store:

```typescript
const { error } = useDiet();

if (error) {
  return <ErrorMessage message={error} />;
}
```

## Styling with NativeWind

The app uses NativeWind (Tailwind CSS) for React Native:

```typescript
<View className="flex-1 bg-white px-6 py-4">
  <Text className="text-2xl font-bold mb-4">Title</Text>
  <Input className="border border-gray-300 rounded-lg p-3 mb-4" />
  <Button className="bg-blue-500 rounded-lg p-4" />
</View>
```

Common classes:

- Layout: `flex-1`, `flex-row`, `items-center`, `justify-center`
- Spacing: `px-6`, `py-4`, `mb-4`, `mt-2`
- Colors: `bg-white`, `text-blue-600`, `border-gray-300`
- Typography: `text-2xl`, `font-bold`, `text-center`
- Sizing: `w-full`, `h-screen`, `rounded-lg`

## Testing

### Manual Testing Checklist

- [ ] Login with valid credentials
- [ ] Login with invalid credentials (error message)
- [ ] Sign up new account
- [ ] Forgot password flow
- [ ] Add meal entry
- [ ] Add progress entry
- [ ] View daily summary
- [ ] View progress stats
- [ ] User profile page
- [ ] Logout

### Debug Mode

Enable debug logging:

```typescript
// In services/apiClient.ts
if (__DEV__) {
  console.log('API Call:', config);
}
```

## Common Issues & Solutions

### Issue: "Cannot find module" error

**Solution**: Ensure all imports use correct relative paths:

```typescript
// ✓ Correct
import { useAuth } from '../../hooks';

// ✗ Wrong
import { useAuth } from '../hooks';
```

### Issue: App crashes on startup

**Solution**:

1. Clear Expo cache: `npx expo start --clear`
2. Clear node_modules: `rm -rf node_modules && npm install`
3. Check for TypeScript errors: `npx tsc --noEmit`

### Issue: API calls not working

**Solution**:

1. Verify API URL in `.env.local`
2. Check backend is running
3. Verify token in AsyncStorage (DevTools)
4. Check CORS settings if using web

### Issue: State not updating

**Solution**:

1. Verify Zustand action is called
2. Check store mutation pattern (use `set()`)
3. Verify component is using hook correctly
4. Check React DevTools with Zustand plugin

## Performance Tips

1. **Memoize Components**

```typescript
import React from 'react';

const MealItem = React.memo(({ meal }) => (
  // Component
));
```

2. **Optimize List Rendering**

```typescript
<FlatList
  data={meals}
  renderItem={({ item }) => <MealItem meal={item} />}
  keyExtractor={(item) => item.id}
/>
```

3. **Lazy Load Images**

```typescript
<Image
  source={{ uri: imageUrl }}
  PlaceholderContent={<Spinner />}
/>
```

## Deployment

### Building for Production

#### Android

```bash
eas build --platform android --auto-submit
```

#### iOS

```bash
eas build --platform ios
```

#### Web

```bash
eas build --platform web
```

See [Expo EAS documentation](https://docs.expo.dev/eas/) for details.

## Useful Resources

- [Expo Documentation](https://docs.expo.dev)
- [Expo Router Guide](https://docs.expo.dev/routing/introduction)
- [React Native Docs](https://reactnative.dev)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [NativeWind CSS](https://www.nativewind.dev)
- [Axios Documentation](https://axios-http.com)

## Getting Help

1. Check the README.md for feature overview
2. Review component examples in the codebase
3. Check store implementations for patterns
4. Look at existing screens for similar features

## Next Steps

1. Connect to your backend API
2. Test authentication flow
3. Add additional features
4. Customize styling/branding
5. Build and deploy to stores
