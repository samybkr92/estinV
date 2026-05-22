# Estinvents — Campus Platform

**Estinvents** is a student-oriented web application designed for **ESTIN University** to centralize key campus services into a single platform. It helps students and staff manage day-to-day activities in a structured way by providing modules for **Events**, **Attendance**, **Schedule**, **Lost & Found**, and **News/Announcements**.

From a presentation and product perspective, the goal of the project is simple: reduce fragmentation. Instead of relying on separate documents or manual processes, the platform offers one user-friendly interface where users can access information, complete common tasks (such as registering for events or reporting a lost item), and keep campus data organized.

Technically, Estinvents is implemented as a web app with a **React/Vite frontend** and an **Express backend**, connected to a **MongoDB Atlas** database. Authentication is handled via **Google OAuth**, with access restricted to **@estin.dz** accounts to ensure only the intended campus community can use the system.


The platform is designed around real campus workflows. For example, the **Events** module allows authorized users to create events (workshops, conferences, sports, cultural activities, announcements, etc.), share details like location and timing, and let students register for events. The **Attendance** module supports session-based attendance logs with status handling (present, delayed, cancelled), delay minutes, optional notes, and course/session information. The **Schedule** module organizes lecture/TD/TP slots by **year**, **section**, **semester**, and **speciality** so students can quickly find the classes that apply to them.

Estinvents also includes a practical community feature: **Lost & Found**. Users can report items they lost or found, including descriptions, categories, location, contact information, and — importantly — a **photo upload** to make reports easier to verify. Each item includes a status flow (open/resolved), allowing the campus community to collaborate until issues are resolved. For persistent image storage, the backend integrates **Cloudinary**, ensuring Lost & Found photos remain available across deployments.

To keep the campus informed, the **News** module supports creating and publishing articles and announcements. Content can be filtered by category and displayed in a timeline-style layout. Finally, for campus administrators and staff, an **Admin console** provides centralized management of key resources: events, attendance logs, lost & found items, news content, and user accounts.

## Authentication & Access Control

Estinvents uses **Google OAuth** for authentication and restricts access to **@estin.dz** accounts. During login, the backend automatically classifies users based on email patterns and can request additional role information when needed. An additional admin promotion endpoint is supported for setting up administrative users after deployment.

## Tech Stack

- **Frontend**: React + Vite (SPA)
- **Backend**: Node.js + Express
- **Database**: MongoDB (MongoDB Atlas)
- **Auth**: Google OAuth (Google identity tokens)
- **Uploads / Photos**: Cloudinary (persistent Lost & Found images)

## Deployment (for a real demo)

To make the project presentable (and not limited to localhost), it is designed to be deployed using:
- **Frontend**: Vercel (React/Vite build)
- **Backend**: Render (Node/Express + REST APIs)
- **Database**: MongoDB Atlas
- **Uploads/Photos**: Cloudinary (keeps Lost & Found images available)

For the exact setup (MongoDB URI, Google OAuth allowed origins, Render/Vercel environment variables, etc.), follow: **[HOSTING_GUIDE.md](./HOSTING_GUIDE.md)**.


## Local Development

### Backend
Run the server:

```bash
npm run start
```

### Frontend
Start the development server:

```bash
npm run dev
```

## Notes (for your presentation)

This project demonstrates a complete web application workflow:

- **Frontend**: user interface and routing for campus services
- **Backend**: REST APIs, authentication, and role-based access (admin console)
- **Database**: persistent storage with MongoDB Atlas
- **Uploads**: Cloudinary integration for stable Lost & Found images

During the demo, keep in mind that Google OAuth is restricted to **@estin.dz**, and the deployed configuration must match the OAuth client IDs + API URL in the hosting environment.

---

Built to improve campus communication and organization at ESTIN University—Estinvents helps students and staff stay connected with less effort and faster access to the information that matters.

