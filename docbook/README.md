# DocBook – Doctor Appointment Booking System

Patients search for doctors and book time slots; doctors manage availability; admins oversee the clinic.

**Stack** – Backend: Express, Mongoose, dotenv, bcrypt, jsonwebtoken · Frontend: React (Vite), react-router-dom, Fetch API, Context API

## Features
- Roles: patient, doctor, admin (JWT auth, role-protected routes)
- Doctor profile with specialisation and weekly availability (day, start, end, slot length)
- Slot listing and booking; **double booking prevented by a unique compound index** on `{doctor, date, startTime}` (partial: only `status: "booked"`, so cancelled slots free up)
- Appointment status flow: `booked → completed | cancelled`, plus cancel and reschedule
- Doctor dashboard: today's and upcoming appointments (mark completed / cancel)
- Admin monthly report using a MongoDB aggregation pipeline (appointments per doctor, cancellation rate)

Main collections: `User`, `DoctorProfile`, `Appointment`

## Setup
Requires Node 18+ and a running MongoDB (local or Atlas).

```bash
# 1. Backend
cd backend
npm install
# edit .env (MONGO_URI, JWT_SECRET)
npm run seed      # creates admin: admin@docbook.com / admin123 (change in .env)
npm run dev       # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev       # http://localhost:5173  (proxies /api to :5000)
```

## Usage
1. Register as **Doctor** → open *My Profile*, set specialisation & availability (default Mon–Fri 09:00–17:00, 30 min).
2. Register as **Patient** → *Find Doctors* → pick a date → click a slot to book.
3. *My Appointments*: cancel or reschedule.
4. Doctor *Dashboard*: today's/upcoming appointments.
5. Login as admin → *Monthly Report*.

## API
| Method | Route | Role |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | any |
| GET | /api/doctors?q=&specialization= | public |
| GET/PUT | /api/doctors/me | doctor |
| GET | /api/doctors/:id, /api/doctors/:id/slots?date=YYYY-MM-DD | public |
| POST | /api/appointments | patient |
| GET | /api/appointments/mine | patient |
| GET | /api/appointments/doctor/dashboard | doctor |
| PATCH | /api/appointments/:id/cancel | patient / doctor / admin |
| PATCH | /api/appointments/:id/reschedule | patient |
| PATCH | /api/appointments/:id/complete | doctor |
| GET | /api/admin/report?month=YYYY-MM | admin |
