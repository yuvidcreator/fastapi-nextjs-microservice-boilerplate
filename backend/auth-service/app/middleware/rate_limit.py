"""
Rate Limiting Middleware

Rate limiting is essential for protecting your API from:
1. **Brute force attacks** - Attackers trying many passwords
2. **DDoS attacks** - Overwhelming the server with requests
3. **Resource abuse** - Users making too many expensive operations
4. **Scraping** - Bots extracting all your data

How it works:
- Track requests per IP address
- Allow N requests per time window (e.g., 60 requests per minute)
- Block requests that exceed the limit
- Return 429 Too Many Requests status

This is a simple in-memory implementation. For production with multiple
servers, use Redis-based rate limiting so limits work across all servers.

Example:
- User makes 61st request within a minute
- Middleware returns: 429 Too Many Requests
- Response header includes: Retry-After: 45 (seconds until reset)
"""

import time
from collections import defaultdict
from typing import Dict, List, Callable

from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Rate Limiting Middleware
    
    Limits the number of requests per IP address within a time window.
    
    How it works:
    1. Extract client IP from request
    2. Get timestamp of current request
    3. Load previous requests from this IP (from cache)
    4. Remove requests older than the time window
    5. Check if remaining requests < limit
    6. If yes, allow request and add timestamp to cache
    7. If no, reject request with 429 status
    
    Data Structure:
    {
        "192.168.1.1": [1234567890, 1234567891, 1234567892],  # Timestamps
        "192.168.1.2": [1234567893, 1234567894],
    }
    
    Memory Management:
    Old timestamps are automatically removed, so the cache doesn't grow forever.
    
    Limitations:
    - In-memory: Lost on restart, doesn't work across multiple servers
    - No user-specific limits (only IP-based)
    - No endpoint-specific limits (same limit for all routes)
    
    Production Improvements:
    - Use Redis for distributed rate limiting
    - Different limits for different endpoints
    - Different limits for authenticated vs anonymous users
    - Exponential backoff for repeated violations
    """
    
    def __init__(
        self,
        app: ASGIApp,
        calls: int = 1000,
        period: int = 60
    ):
        """
        Initialize rate limiting middleware
        
        Args:
            app: The ASGI application (FastAPI app)
            calls: Maximum number of calls allowed
            period: Time period in seconds (e.g., 60 = 1 minute)
            
        Example:
            # Allow 100 requests per minute
            app.add_middleware(RateLimitMiddleware, calls=100, period=60)
            
            # Allow 1000 requests per hour
            app.add_middleware(RateLimitMiddleware, calls=1000, period=3600)
        """
        super().__init__(app)
        self.calls = calls
        self.period = period
        
        # In-memory cache: IP -> list of timestamps
        # defaultdict automatically creates empty list for new IPs
        self.cache: Dict[str, List[float]] = defaultdict(list)
    
    async def dispatch(
        self,
        request: Request,
        call_next: Callable
    ) -> Response:
        """
        Process each request through rate limiting
        
        This method is called for EVERY request to the API.
        The goal is to:
        1. Check if client has exceeded rate limit
        2. If yes, return 429 Too Many Requests
        3. If no, allow request to proceed
        
        Important: This must be FAST! It runs on every request.
        Complex logic here will slow down your entire API.
        
        Args:
            request: The incoming HTTP request
            call_next: Function to call the next middleware/route handler
            
        Returns:
            Response from the next handler, or 429 error
        """
        # Step 1: Get client IP address
        # In production behind a proxy/load balancer, check X-Forwarded-For header
        client_ip = self._get_client_ip(request)
        
        # Step 2: Get current timestamp
        now = time.time()
        
        # Step 3: Clean up old requests (older than the time window)
        # This keeps our cache from growing indefinitely
        self.cache[client_ip] = [
            timestamp for timestamp in self.cache[client_ip]
            if now - timestamp < self.period
        ]
        
        # Step 4: Check rate limit
        if len(self.cache[client_ip]) >= self.calls:
            # Rate limit exceeded!
            
            # Calculate when the limit will reset
            # (when the oldest request timestamp expires)
            oldest_request = min(self.cache[client_ip])
            retry_after = int(self.period - (now - oldest_request)) + 1
            
            # Return 429 Too Many Requests
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "error": "Rate limit exceeded",
                    "detail": f"Too many requests. Maximum {self.calls} requests per {self.period} seconds.",
                    "retry_after": retry_after,
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(self.calls),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(int(oldest_request + self.period)),
                }
            )
        
        # Step 5: Add current request timestamp to cache
        self.cache[client_ip].append(now)
        
        # Step 6: Allow request to proceed
        response = await call_next(request)
        
        # Step 7: Add rate limit headers to response
        # This tells clients how many requests they have left
        remaining = self.calls - len(self.cache[client_ip])
        response.headers["X-RateLimit-Limit"] = str(self.calls)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-RateLimit-Reset"] = str(int(now + self.period))
        
        return response
    
    def _get_client_ip(self, request: Request) -> str:
        """
        Extract client IP address from request
        
        Getting the real client IP is tricky when behind proxies/load balancers.
        The request.client.host gives you the immediate client, which might be
        the load balancer, not the actual user.
        
        Order of preference:
        1. X-Forwarded-For header (set by proxy)
        2. X-Real-IP header (set by nginx)
        3. request.client.host (direct connection)
        
        Security Warning:
        X-Forwarded-For can be spoofed! In production:
        - Only trust this header if requests come through your load balancer
        - Configure your load balancer to override client-provided headers
        - Consider using a trusted header like CF-Connecting-IP (Cloudflare)
        
        Args:
            request: FastAPI request object
            
        Returns:
            Client IP address as string
        """
        # Try X-Forwarded-For first (standard header from proxies)
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            # X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
            # The first IP is the original client
            return forwarded_for.split(",")[0].strip()
        
        # Try X-Real-IP (used by nginx)
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip.strip()
        
        # Fallback to direct connection IP
        if request.client:
            return request.client.host
        
        # Ultimate fallback (should never happen)
        return "0.0.0.0"


# ============================================================================
# Production-Ready Rate Limiter with Redis (Future Enhancement)
# ============================================================================

"""
For production with multiple servers, use Redis-based rate limiting:

```python
import redis
from datetime import timedelta

class RedisRateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, calls: int, period: int, redis_url: str):
        super().__init__(app)
        self.calls = calls
        self.period = period
        self.redis = redis.from_url(redis_url)
    
    async def dispatch(self, request: Request, call_next):
        client_ip = self._get_client_ip(request)
        key = f"rate_limit:{client_ip}"
        
        # Increment counter
        current = self.redis.incr(key)
        
        # Set expiry on first request
        if current == 1:
            self.redis.expire(key, self.period)
        
        # Check limit
        if current > self.calls:
            ttl = self.redis.ttl(key)
            return JSONResponse(
                status_code=429,
                content={"error": "Rate limit exceeded"},
                headers={"Retry-After": str(ttl)}
            )
        
        return await call_next(request)
```

Benefits of Redis:
- Works across multiple servers (distributed)
- Persists across restarts
- Can implement complex rate limiting (sliding windows, token bucket)
- Can have different limits per endpoint
- Can have different limits per user
"""


# Export
__all__ = ["RateLimitMiddleware"]