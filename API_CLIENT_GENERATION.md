# API Client Generation with NSwag

This project uses NSwag to automatically generate TypeScript API client code from the Swagger/OpenAPI specification.

## Configuration

The NSwag configuration is defined in `nswag.json` with the following key settings:

- **Source**: Fetches OpenAPI specification from `https://localhost:7265/swagger/v1/swagger.json`
- **Output**: Generates TypeScript client code to `src/app/services/api-client.generated.ts`
- **Template**: Angular template with HttpClient integration
- **Client Class**: `ApiClient`
- **RxJS Version**: 7.0 (compatible with Angular)

## Usage

### Prerequisites

Make sure your backend API is running on `https://localhost:7265` and the Swagger endpoint is accessible.

### Generate API Client

Run the following command to generate the TypeScript API client:

```bash
npm run generate-api
```

Or directly using NSwag:

```bash
npx nswag run nswag.json
```

### Using the Generated Client

1. **Import the generated client** in your Angular service or component:

```typescript
import { ApiClient } from './services/api-client.generated';
```

2. **Inject HttpClient** in your Angular module (usually already done in modern Angular):

```typescript
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  imports: [HttpClientModule],
  // ...
})
export class AppModule { }
```

3. **Use the API client** in your services:

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiClient } from './api-client.generated';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private apiClient: ApiClient;

  constructor(private http: HttpClient) {
    this.apiClient = new ApiClient(http, 'https://localhost:7265');
  }

  // Use the generated methods
  getData() {
    return this.apiClient.getData(); // Replace with actual method names
  }
}
```

## Configuration Options

The `nswag.json` file includes several important configuration options:

- **`className`**: Name of the generated client class (`ApiClient`)
- **`template`**: Set to `Angular` for Angular-specific code generation
- **`httpClass`**: Uses `HttpClient` for HTTP requests
- **`rxJsVersion`**: Set to 7.0 to match Angular's RxJS version
- **`typeScriptVersion`**: Set to 4.3 for modern TypeScript features
- **`generateClientClasses`**: Generates client classes for API endpoints
- **`wrapDtoExceptions`**: Wraps API exceptions in custom exception classes

## Troubleshooting

### SSL Certificate Issues

If you encounter SSL certificate issues when connecting to `https://localhost:7265`, you may need to:

1. Use the HTTP endpoint instead (update the URL in `nswag.json`)
2. Configure your development environment to trust the SSL certificate
3. Add SSL certificate validation bypass (not recommended for production)

### CORS Issues

Make sure your backend API is configured to allow CORS requests from your Angular development server (typically `http://localhost:4200`).

### Regenerating After API Changes

Whenever your backend API changes:

1. Ensure the backend is running
2. Run `npm run generate-api` to regenerate the client
3. Update your Angular services to use any new or modified API methods

## File Structure

```
├── nswag.json                              # NSwag configuration
├── src/app/services/api-client.generated.ts # Generated API client (auto-generated)
└── API_CLIENT_GENERATION.md               # This documentation
```

**Note**: The generated file `api-client.generated.ts` should not be manually edited as it will be overwritten when regenerated.
