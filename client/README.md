# CRM Game - Frontend

React frontend for the Online Game CRM application.

## 🚀 How to Run

### 1. Install Dependencies (Already Done!)

```bash
cd client
npm install
```

### 2. Start the Backend First

Make sure your backend is running on port 3000:

```bash
# In the root directory (not client folder)
npm run dev
```

### 3. Start the Frontend

```bash
# In the client folder
npm run dev
```

The app will open at **http://localhost:3001**

## 🎯 Features

- ✅ Login authentication with JWT
- ✅ Role-based routing (Agent, Supervisor, Admin)
- ✅ Agent Dashboard with statistics
- ✅ Member generation system
- ✅ Transaction reporting
- ✅ Follow-up scheduling
- ✅ Admin/Supervisor dashboard
- ✅ Responsive mobile-first design
- ✅ Tailwind CSS styling

## 📁 Project Structure

```
client/
├── src/
│   ├── pages/
│   │   ├── Login.jsx           # Login page
│   │   ├── agent/
│   │   │   ├── Dashboard.jsx   # Agent dashboard
│   │   │   ├── Generate.jsx    # Member generation
│   │   │   ├── Reports.jsx     # Transaction reports
│   │   │   └── FollowUp.jsx    # Follow-up scheduling
│   │   └── admin/
│   │       └── Dashboard.jsx   # Admin/Supervisor dashboard
│   ├── services/
│   │   └── api.js              # Axios API config
│   ├── App.jsx                 # Main app with routing
│   ├── main.jsx                # React entry point
│   └── index.css               # Global styles
├── index.html
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS config
└── package.json
```

## 🔐 Demo Accounts

After setting up the database, you can login with:

- **Agent**: agent@crm.com / password123
- **Supervisor**: supervisor@crm.com / password123
- **Admin**: admin@crm.com / password123

## 🛠 Technology Stack

- **React 18** - UI framework
- **Vite** - Build tool (faster than CRA!)
- **React Router DOM 6** - Client-side routing
- **Axios** - HTTP client with interceptors
- **Tailwind CSS** - Utility-first CSS
- **Chart.js** - Charts for admin dashboard
- **Font Awesome** - Icons

## 📡 API Integration

The frontend connects to the backend at `http://localhost:3000/api`

Vite proxy is configured to forward `/api` requests to the backend automatically.

## 🎨 Styling

This project uses Tailwind CSS for styling. The components are mobile-first and responsive.

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 📝 Notes

- The frontend expects the backend to be running on port 3000
- JWT tokens are stored in localStorage
- The app uses localStorage for some temporary data (follow-ups, reports)
- All API calls include JWT token in Authorization header
- If 401 error occurs, user is automatically redirected to login

## 🐛 Troubleshooting

### "Cannot connect to backend"

Make sure backend is running: `npm run dev` (in root directory)

### "Port 3001 already in use"

Change port in `vite.config.js`:

```js
server: {
  port: 3002, // or any available port
}
```

### "Tailwind styles not working"

Run: `npm install` again and restart dev server

## 🚢 Production Build

```bash
npm run build
```

This creates a `dist` folder with optimized production files.

To preview the production build:

```bash
npm run preview
```

---

**Ready to roll! 🎮👑**
