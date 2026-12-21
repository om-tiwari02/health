import mongoose from 'mongoose'
const { Schema, model } = mongoose
export const roles = ['patient', 'hospital_admin', 'platform_admin']
export const User = model(
  'User',
  new Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    facilityId: String,
    approvalRef: String,
    emailVerified: Boolean,
    sessionVersion: { type: Number, default: 0 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: roles, default: 'patient' },
  }),
  'users',
)
export const Profile = model(
  'Profile',
  new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true },
    age: Number,
    city: String,
    allergies: [String],
    consentGiven: { type: Boolean, default: false },
  }),
  'patient_profiles',
)
export const Procedure = model(
  'Procedure',
  new Schema({ procedureId: { type: String, unique: true }, name: String, specialty: String }),
  'catalog_procedures',
)
export const Facility = model(
  'Facility',
  new Schema({
    facilityId: { type: String, unique: true },
    name: String,
    lat: Number,
    lng: Number,
    specialties: [String],
    partner: Boolean,
    category: String,
    ayushmanEmpanelled: Boolean,
    emergency: Boolean,
    area: String,
  }),
  'catalog_facilities',
)
