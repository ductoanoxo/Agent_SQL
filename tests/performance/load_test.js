import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 5 },  // Warm up: Ramp-up to 5 users
    { duration: '15s', target: 10 }, // Load: Ramp-up to 10 users
    { duration: '5s', target: 0 },   // Cool down: Ramp-down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.05'],   // Error rate must be under 5%
  },
};

export default function () {
  const gatewayUrl = 'http://localhost:8000';
  const headers = { 'Content-Type': 'application/json' };

  // 1. Test Gateway Health endpoint
  const healthRes = http.get(`${gatewayUrl}/health`, { headers });
  check(healthRes, {
    'health status is 200': (r) => r.status === 200,
  });

  sleep(0.5);

  // 2. Test Gateway History endpoint
  const historyRes = http.get(`${gatewayUrl}/history`, { headers });
  check(historyRes, {
    'history status is 200': (r) => r.status === 200,
  });

  sleep(0.5);
}
