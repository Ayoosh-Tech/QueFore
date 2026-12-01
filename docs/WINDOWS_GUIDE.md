# Running QueFore on Windows (beginner guide)

## 1. Install the tools you need

1. **Node.js 20 or newer (LTS):** download from https://nodejs.org and run the installer
   with the default options.
2. **Visual Studio Code:** download from https://code.visualstudio.com.
3. **Git (optional but recommended):** https://git-scm.com.

To check Node is installed, open **Command Prompt** (press the Windows key, type `cmd`)
and run:

```
node -v
npm -v
```

You should see version numbers.

## 2. Extract the project

1. Find `QueFore-Complete-Application.zip` in your Downloads folder.
2. Right-click it and choose **Extract All…**, then **Extract**.
3. You now have a folder called `QueFore`. Move it somewhere easy, such as `Documents`.

## 3. Open the project in VS Code

1. Open VS Code.
2. Choose **File → Open Folder…** and select the `QueFore` folder.
3. Open the built-in terminal with **Terminal → New Terminal**.

## 4. Set up the database (MongoDB Atlas, free)

1. Create a free account at https://www.mongodb.com/atlas.
2. Create a free **M0** cluster.
3. Under **Database Access**, create a user with a password.
4. Under **Network Access**, add your IP address (or `0.0.0.0/0` for testing only).
5. Click **Connect → Drivers** and copy the connection string. Replace `<password>` with
   your password and add `/quefore` before the `?` so it looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/quefore?retryWrites=true&w=majority`

## 5. Configure the backend

In the terminal:

```
cd server
copy .env.example .env
```

Open `server\.env` in VS Code and paste your connection string into `MONGODB_URI`.
Set `JWT_SECRET` to any long random text (at least 16 characters).

## 6. Install and start the backend

```
npm install
npm run seed
npm run dev
```

- `npm install` downloads the libraries (takes a minute).
- `npm run seed` adds **fictional demonstration** locations and reports.
- `npm run dev` starts the API at http://localhost:5000. Check http://localhost:5000/api/health.

Leave this terminal running.

## 7. Install and start the frontend

Open a **second** terminal (the **+** button in the terminal panel) and run:

```
cd client
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## 8. Run the automated tests

In the `server` folder:

```
npm test
```

## 9. Build for production

In the `client` folder:

```
npm run build
```

The finished files appear in `client\dist`.

## Common problems

- **"npm is not recognized"**: restart VS Code after installing Node.js.
- **"MongooseServerSelectionError"**: check your Atlas password, and that your IP address is
  allowed under Network Access.
- **"JWT_SECRET is missing"**: make sure `server\.env` exists and contains `JWT_SECRET`.
- **Blank map**: map tiles come from OpenStreetMap. Check your internet connection.
