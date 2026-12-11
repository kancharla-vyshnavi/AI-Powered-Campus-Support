# 🎓 UniCare – AI-Powered Campus Support Portal

> **Your Campus Support, Simplified with AI.**

UniCare is an AI-powered campus support platform designed to make it easier for students to find information, resolve common college-related issues, and connect with the right support departments through a unified self-service portal.

The platform brings campus assistance, intelligent troubleshooting, knowledge resources, and support request management together in one place.

## 🚀 Project Overview

Students often face difficulties finding the right department, understanding college procedures, and resolving technical or administrative issues.

UniCare aims to simplify this experience by providing a centralized platform where students can:

- Ask questions through an AI-powered assistant.
- Identify and troubleshoot common problems.
- Upload screenshots of errors for visual analysis.
- Explore campus-related information.
- Submit and track support requests.
- Receive notifications about their requests.

## ✨ Key Features

### 🤖 1. AI Assistant
- Conversational assistance for campus-related queries.
- Student-friendly explanations and guidance.
- Interactive question-and-answer experience.

### 🔍 2. AI Visual Problem Detective
- Upload screenshots of college portal errors and technical issues.
- AI-powered visual analysis to identify visible error messages.
- Explanation of possible causes.
- Step-by-step troubleshooting recommendations.
- Suggestions for the relevant support department.

### 🧭 3. Guided Solver
- Guided troubleshooting for common campus problems.
- Step-by-step assistance to help students resolve issues.

### 📚 4. Knowledge Base
- Centralized campus support information.
- Easy access to useful guidance and resources.

### 📝 5. Support Request Management
- Submit support requests.
- View and track submitted requests.
- Follow the progress of reported issues.

### 🔔 6. Notifications
- Updates about support requests.
- Important notifications within the portal.

### 👤 7. User Profile
- Personalized user profile.
- Account information and profile management.

## 👥 User Roles

UniCare supports role-based access for:

| Role | Purpose |
|---|---|
| Student | Access AI assistance, troubleshoot issues, and submit support requests. |
| Department Staff | Support and manage student-related requests. |
| Admin | Administrative access and platform management. |

## 🛠️ Technology Stack

The project uses the following technologies:

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | CSS / Tailwind CSS (as implemented) |
| Backend | Python |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Development | Anti Gravity IDE |
| Version Control | Git and GitHub |
| Deployment | Vercel |

*Note: Update this table if your final implementation uses additional technologies or a different backend/database configuration.*

## 🎨 UI Design

UniCare follows a modern campus-support interface with:

- Midnight Navy: `#243B53`
- Steel Blue: `#486581`
- Cloud White: `#F0F4F8`
- Light Blue: `#D9EAFB`
- White: `#FFFFFF`

The interface focuses on clarity, accessibility, and a consistent experience across the portal.

## 📁 Project Structure

```text
UniCare/
│
├── app/                 # Next.js application
├── backend/             # Backend application and services
├── lib/                 # Shared utilities and libraries
├── public/              # Static assets
├── static/              # Static resources
├── tests/               # Test files
├── uploads/             # Uploaded files
│
├── app.py               # Python application entry point
├── package.json         # Node.js dependencies and scripts
├── requirements.txt     # Python dependencies
├── next.config.ts       # Next.js configuration
├── tsconfig.json        # TypeScript configuration
├── README.md            # Project documentation
└── .gitignore           # Git ignored files
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js and npm
- Python 3
- Git
- Google Gemini API key (for Gemini-powered features)

### 1. Clone the Repository

```bash
git clone https://github.com/kancharla-vyshnavi/AI-Powered-Campus-Support.git
```

### 2. Navigate to the Project

```bash
cd AI-Powered-Campus-Support
```

### 3. Install Frontend Dependencies

```bash
npm install
```

### 4. Install Backend Dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure Environment Variables

Create a `.env.local` file for the required application environment variables.

For Gemini integration, configure your API key on the server side:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Never commit API keys or other secrets to GitHub.

### 6. Run the Application

Start the frontend using the development script configured in `package.json`:

```bash
npm run dev
```

Run the Python backend using its configured entry point and startup instructions.

## ☁️ Deployment

The frontend can be deployed using **Vercel**.

General deployment steps:

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required build settings.
4. Add the necessary environment variables in Vercel.
5. Deploy the application.

**Important:** If the Python backend runs as a separate service, deploy it to a Python-compatible hosting platform and configure the frontend's backend URL accordingly. Vercel deployment of the frontend alone does not automatically host a separate Python server.

## 🔐 Security

- Keep API keys in server-side environment variables.
- Never expose private credentials in frontend code.
- Validate uploaded files before processing.
- Avoid storing sensitive student information unnecessarily.
- Apply appropriate access controls to user-specific support requests.

## 🎯 Project Objective

The main objective of UniCare is to simplify campus support by combining AI-powered assistance, visual troubleshooting, and support request management into one accessible platform.

Instead of navigating multiple channels to find help, students can use one centralized portal to understand problems and reach the appropriate support team.

## 👩‍💻 Development Team

**Project:** UniCare – AI-Powered Campus Support Portal  
**Challenge:** ServiceNow Virtual Co-Innovation Day  
**Track:** Track 04 – Self-Service Support Portal

## 📌 Future Enhancements

- Enhanced AI-powered campus assistance.
- More visual troubleshooting capabilities.
- Improved support request workflows.
- Expanded campus knowledge resources.
- Additional accessibility and personalization features.

---

⭐ **UniCare – Making Campus Support Simpler, Smarter, and More Accessible.**
