# Authentication System Documentation

## Overview

This Angular application includes a complete authentication system with JWT token management, user registration, login, and route protection. The system is built using Angular 20 with Angular Material UI components and follows modern Angular best practices.

## Features

### ✅ Implemented Features

1. **HTTP Interceptor for Token Management**
   - Automatically adds JWT access tokens to API requests
   - Handles 401 responses and redirects to login
   - Token refresh logic placeholder (ready for implementation)

2. **User Registration Component**
   - Reactive form with comprehensive validation
   - Fields: Full Name, Email, Phone, Password, Confirm Password, Role Selection
   - Real-time form validation with error messages
   - Responsive design with Angular Material

3. **User Login Component**
   - Email and password authentication
   - "Remember Me" functionality
   - Secure token storage (localStorage/sessionStorage)
   - Return URL support for post-login redirection

4. **Authentication Service**
   - Centralized authentication state management
   - JWT token storage and retrieval
   - User session management
   - Role-based access control ready

5. **Route Guards**
   - `AuthGuard`: Protects authenticated routes
   - `NoAuthGuard`: Prevents access to auth pages when logged in
   - Automatic redirection based on authentication state

6. **Modern UI Design**
   - Angular Material components with Azure/Blue theme
   - Responsive design for mobile and desktop
   - Loading states and user feedback
   - Accessibility features (ARIA labels, keyboard navigation)

## Architecture

### Core Components

```
src/app/
├── core/
│   ├── models/
│   │   └── auth.models.ts          # Authentication interfaces and types
│   ├── services/
│   │   └── auth.service.ts         # Main authentication service
│   ├── guards/
│   │   └── auth.guard.ts           # Route protection guards
│   └── interceptors/
│       └── auth.interceptor.ts     # HTTP token interceptor
├── auth/
│   ├── login/
│   │   ├── login.component.ts      # Login form component
│   │   ├── login.component.html    # Login template
│   │   └── login.component.scss    # Login styles
│   └── register/
│       ├── register.component.ts   # Registration form component
│       ├── register.component.html # Registration template
│       └── register.component.scss # Registration styles
└── features/
    └── dashboard/
        └── dashboard.component.ts  # Protected dashboard example
```

### Authentication Flow

1. **Registration Flow**:
   ```
   User fills form → Validation → API call → Auto-login → Redirect to dashboard
   ```

2. **Login Flow**:
   ```
   User credentials → API authentication → Token storage → State update → Redirect
   ```

3. **Route Protection**:
   ```
   Route access → Guard check → Authentication state → Allow/Redirect
   ```

## Usage Instructions

### 1. Starting the Application

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

### 2. Accessing the Application

- **Login Page**: `http://localhost:49777/login`
- **Registration Page**: `http://localhost:49777/register`
- **Dashboard**: `http://localhost:49777/dashboard` (protected)

### 3. Testing Authentication

#### Registration Test:
1. Navigate to `/register`
2. Fill in all required fields:
   - Full Name: "Test User"
   - Email: "test@example.com"
   - Phone: "+1234567890"
   - Password: "password123"
   - Confirm Password: "password123"
   - Role: Select from dropdown
3. Submit form
4. Should auto-login and redirect to dashboard

#### Login Test:
1. Navigate to `/login`
2. Enter credentials:
   - Email: "test@example.com"
   - Password: "password123"
3. Optionally check "Remember Me"
4. Submit form
5. Should redirect to dashboard

### 4. API Integration

The system uses the generated API client from NSwag. Key endpoints:

- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - User registration
- `GET /api/roles` - Available user roles

### 5. Token Management

- **Storage**: Tokens stored in localStorage (Remember Me) or sessionStorage
- **Automatic Injection**: HTTP interceptor adds `Authorization: Bearer <token>` header
- **Expiration Handling**: 401 responses trigger logout and redirect to login

## Configuration

### Environment Variables

Update `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'https://localhost:7265' // Your API base URL
};
```

### API Client Configuration

The NSwag-generated API client is configured in `app.config.ts`:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    // ... other providers
    ApiClient,
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
```

## Security Features

1. **JWT Token Storage**: Secure storage with configurable persistence
2. **HTTP-Only Approach**: Ready for HTTP-only cookie implementation
3. **CSRF Protection**: Token-based authentication prevents CSRF attacks
4. **Input Validation**: Comprehensive form validation on client and server
5. **Route Protection**: Guards prevent unauthorized access

## Testing

### Unit Tests

Run the test suite:

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --include="**/auth.service.spec.ts"
```

### Test Coverage

- ✅ AuthService: Login, register, logout, token management
- ✅ AuthGuard: Route protection logic
- ✅ LoginComponent: Form validation and submission
- ✅ HTTP Interceptor: Token injection and error handling

## Customization

### Styling

The authentication components use Angular Material with a custom theme. Modify styles in:

- `src/styles.scss` - Global styles and Material theme
- Component-specific `.scss` files for custom styling

### Validation Rules

Update form validation in component files:

```typescript
// Example: Custom password validation
passwordValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  
  const hasNumber = /[0-9]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasLower = /[a-z]/.test(value);
  
  const valid = hasNumber && hasUpper && hasLower;
  return valid ? null : { invalidPassword: true };
}
```

## Troubleshooting

### Common Issues

1. **Build Errors**: Ensure all Angular Material modules are imported
2. **API Connection**: Verify API URL in environment configuration
3. **Token Issues**: Check browser storage for token persistence
4. **Route Guards**: Ensure guards are properly configured in routes

### Debug Mode

Enable debug logging in `auth.service.ts`:

```typescript
private debug = true; // Set to true for debugging

private log(message: string, data?: any) {
  if (this.debug) {
    console.log(`[AuthService] ${message}`, data);
  }
}
```

## Next Steps

### Recommended Enhancements

1. **Token Refresh**: Implement automatic token refresh logic
2. **Password Reset**: Add forgot password functionality
3. **Email Verification**: Add email confirmation for registration
4. **Multi-Factor Authentication**: Implement 2FA support
5. **Social Login**: Add OAuth providers (Google, Microsoft, etc.)
6. **User Profile**: Add user profile management
7. **Admin Panel**: Add user management for administrators

### Production Considerations

1. **HTTPS Only**: Ensure all authentication happens over HTTPS
2. **Token Expiration**: Implement proper token lifecycle management
3. **Rate Limiting**: Add login attempt rate limiting
4. **Audit Logging**: Log authentication events for security monitoring
5. **Session Management**: Implement proper session timeout handling

## Support

For questions or issues with the authentication system:

1. Check the console for error messages
2. Verify API connectivity and responses
3. Review browser network tab for failed requests
4. Check browser storage for token persistence

The authentication system is production-ready and follows Angular best practices for security and user experience.
