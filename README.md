# Proximity Search Microservice

A standalone microservice for real-time driver location tracking and nearby driver search, built on AWS Lambda + API Gateway + ElastiCache (Redis).

## Architecture

```
POST /driver/location          GET /drivers/nearby
        │                              │
  API Gateway                    API Gateway
        │                              │
  Lambda: driver-location        Lambda: proximity-search
        │                              │
        └──────────┬───────────────────┘
                   ▼
         ElastiCache Redis
         (GEOADD / GEORADIUS)
```

## API

### Update driver location
```
POST /driver/location
Content-Type: application/json

{
  "driverId": "drv-001",
  "lat": 37.7749,
  "lng": -122.4194
}
```

**Response 200**
```json
{ "status": "ok", "driverId": "drv-001" }
```

### Search nearby drivers
```
GET /drivers/nearby?lat=37.7749&lng=-122.4194&radius=5&unit=km&count=20
```

| Param    | Required | Default | Description                          |
|----------|----------|---------|--------------------------------------|
| `lat`    | yes      | —       | Latitude (-90 to 90)                 |
| `lng`    | yes      | —       | Longitude (-180 to 180)              |
| `radius` | no       | `5`     | Search radius (max 50 km)            |
| `unit`   | no       | `km`    | Unit: `km`, `m`, `mi`, `ft`          |
| `count`  | no       | `20`    | Max results (1–100)                  |

**Response 200**
```json
{
  "drivers": [
    {
      "driverId": "drv-001",
      "distance": 0.0,
      "distanceUnit": "km",
      "location": { "lat": 37.7749, "lng": -122.4194 }
    }
  ],
  "total": 1
}
```

---

## Prerequisites

- [Node.js 18+](https://nodejs.org/)
- [Docker](https://www.docker.com/) (for local Redis)
- [Serverless Framework](https://www.serverless.com/) — only needed for local HTTP emulation or AWS deploy

```bash
npm install -g serverless
```

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

The defaults in `.env.example` work as-is for local development (Redis on `localhost:6379`).

### 3. Start Redis

```bash
docker compose up -d
```

Verify Redis is running:

```bash
docker compose ps
```

### 4. Run the service locally

```bash
sls offline --stage local
```

The service starts at `http://localhost:3000`.

### 5. Seed fake driver data (optional)

```bash
npm run local:seed
```

This populates 10 drivers around San Francisco into Redis.

### 6. Test the endpoints

**Update a driver location:**
```bash
curl -X POST http://localhost:3000/driver/location \
  -H "Content-Type: application/json" \
  -d '{"driverId":"drv-001","lat":37.7749,"lng":-122.4194}'
```

**Find nearby drivers:**
```bash
curl "http://localhost:3000/drivers/nearby?lat=37.7749&lng=-122.4194&radius=5"
```

---

## Tests

### Unit tests (no Docker needed)

```bash
npm test
```

### Integration tests (requires Docker Redis running)

```bash
docker compose up -d
npm run test:integration
```

### Test coverage report

```bash
npm run test:coverage
```

---

## AWS Deployment

### 1. Store secrets in AWS SSM Parameter Store

```bash
aws ssm put-parameter --name /uber/redis/host       --value "<elasticache-endpoint>" --type String
aws ssm put-parameter --name /uber/redis/port       --value "6379"                   --type String
aws ssm put-parameter --name /uber/redis/auth-token --value "<your-auth-token>"      --type SecureString
aws ssm put-parameter --name /uber/vpc/lambda-sg-id --value "<security-group-id>"    --type String
aws ssm put-parameter --name /uber/vpc/subnet-1     --value "<subnet-id>"            --type String
aws ssm put-parameter --name /uber/vpc/subnet-2     --value "<subnet-id>"            --type String
```

> The Lambda functions must be in the **same VPC and subnet group** as the ElastiCache cluster — Redis is not publicly accessible.

### 2. Deploy

```bash
sls deploy
```

### 3. Remove the stack

```bash
sls remove
```

---

## Project Structure

```
uber/
├── src/
│   ├── shared/
│   │   ├── redis-client.js     # Singleton Redis connection (reused across Lambda invocations)
│   │   ├── geo-service.js      # GEOADD / GEORADIUS wrappers
│   │   ├── validators.js       # Input validation
│   │   └── errors.js           # Error classes and HTTP response builder
│   ├── driver-location/
│   │   ├── handler.js          # Lambda: POST /driver/location
│   │   └── handler.test.js
│   └── proximity-search/
│       ├── handler.js          # Lambda: GET /drivers/nearby
│       └── handler.test.js
├── tests/integration/          # Integration tests (require live Redis)
├── scripts/seed-drivers.js     # Seed fake driver positions for local testing
├── docker-compose.yml          # Local Redis
├── serverless.yml              # Deployment config
└── .env.example                # Environment variable template
```
