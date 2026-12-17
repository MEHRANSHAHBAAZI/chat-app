# ChatApp

ChatApp is a Docker-based chat application with a React frontend, NestJS/GraphQL services, PostgreSQL, Redis, and Nginx.

## Run the application (recommended)

Docker Desktop must be installed and running. You also need Node.js, because `npm` is used to start the launcher.

### Windows

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and restart Windows if Docker Desktop asks you to.
2. Open Docker Desktop.
3. Wait until Docker Desktop shows **Engine running**.
4. Download or clone this project, then open the project folder in Windows Terminal or VS Code.
5. Run:

```powershell
npm run start:app
```

The launcher verifies Docker and starts every service. The first start downloads and builds the containers, so it can take several minutes. If Docker is not running, Docker Desktop must be opened and the Engine must show **Engine running**.

When startup finishes, open:

- Application: http://localhost:5173
- Registration: http://localhost:5173/register
- Login: http://localhost:5173/login

## Stop the application

In the project folder, run:

```powershell
npm run docker:stop
```

This stops the containers but keeps the chat data.

## Start it again

Docker Desktop must be running. Then run:

```powershell
npm run start:app
```

## Delete the application data

This removes the containers and their database/Redis volumes:

```powershell
npm run docker:reset
```

After resetting, run `npm run start:app` again.

## Check container status and logs

```powershell
docker compose -p chat-app ps
docker compose -p chat-app logs --follow
```

Press `Ctrl+C` to stop following logs.

## Troubleshooting

### Docker Engine is not running

Open Docker Desktop and wait for **Engine running** before starting ChatApp.

### Port 5173 is already in use

Close another application using port `5173`, or stop the existing ChatApp containers:

```powershell
npm run docker:stop
```

### Changes were made and the app is not updating

Rebuild and restart the containers:

```powershell
npm run start:app
```
