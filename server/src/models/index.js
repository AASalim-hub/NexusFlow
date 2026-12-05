import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const opts = { 
  timestamps: true, 
  versionKey: false, 
  strict: 'throw' 
};

export const User = model('User', new Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 100 
  },

  employeeId: { 
    type: String, 
    unique: true, 
    sparse: true, 
    uppercase: true, 
    trim: true, 
    maxlength: 24 
  },

  authorized: { 
    type: Boolean, 
    default: false, 
    index: true 
  },

  email: { 
    type: String, 
    required: true, 
    lowercase: true, 
    trim: true, 
    unique: true, 
    maxlength: 254, 
    index: true 
  },

  passwordHash: { 
    type: String, 
    required: true, 
    select: false 
  },
  credentialVersion: { type: Number, default: 0, select: false },

  roles: { 
    type: [String], 
    enum: ['intern', 'employee', 'supervisor', 'laptop_monitor', 'admin', 'register', 'service_operator'], 
    default: ['intern'] 
  },

  registerStationAccount: { 
    type: Boolean, 
    default: false 
  },

  supervisors: [{ 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  }],

  active: { 
    type: Boolean, 
    default: true 
  },
}, opts
));

User.schema.index({ 
  registerStationAccount: 1 
}, 

{ 
  unique: true, 
  partialFilterExpression: { 
    registerStationAccount: true 
  } 
});

export const UserCounter = model('UserCounter', new Schema({ 
  _id: { 
    type: String, 
    required: true 
  }, 
  
  sequence: { 
    type: Number, 
    default: 0, 
    min: 0 
  } }, 
  
  { versionKey: false }
));

export const PasswordReset = model('PasswordReset', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { ...opts, timestamps: true }));

export const CustomerService = model('CustomerService', new Schema({
  customerName: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 100 
  },

  contact: { 
    type: String, 
    trim: true, 
    maxlength: 120 
  },

  service: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 140 
  },

  details: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 2000 
  },

  status: { 
    type: String, 
    enum: ['new', 'in_progress', 'completed', 'cancelled'], 
    default: 'new', 
    index: true 
  },
  createdBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  updatedBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  },
}, opts));

export const Laptop = model('Laptop', new Schema({
  assetId: { 
    type: String, 
    required: true, 
    trim: true, 
    unique: true, 
    maxlength: 40 
  },

  model: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 120 
  },
  condition: { 
    type: String, 
    enum: ['good', 'fair', 'repair'], 
    default: 'good' 
  },
  status: { 
    type: String, 
    enum: ['available', 'on_loan', 'maintenance', 'retired'], 
    default: 'available', 
    index: true 
  },

}, opts));

export const LaptopRequest = model('LaptopRequest', new Schema({
  requester: { type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  purpose: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 1000 
  },
  expectedReturn: { 
    type: Date, 
    required: true 
  },
  status: { type: String, 
    enum: ['pending', 'approved', 'rejected', 'issued', 'returned'], 
    default: 'pending', 
    index: true 
  },
  decisionBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  }, 
  decisionAt: Date, 

  remarks: { 
    type: String, 
    maxlength: 1000 
  },

  laptop: { 
    type: Schema.Types.ObjectId, 
    ref: 'Laptop' 
  }, 
  
  issuedAt: Date, 
  issuedBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  },

  returnedAt: Date, 
  returnedBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  }, 
  returnCondition: String, 
  
  returnNotes: { 
    type: String, 
    maxlength: 1000 
  },
}, opts));

export const Attendance = model('Attendance', new Schema({
  user: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  }, 
  workDate: { 
    type: String, 
    required: true 
  },
  userName: { 
    type: String, 
    trim: true, 
    maxlength: 100 
  }, 
  employeeId: { 
    type: String, 
    trim: true, 
    maxlength: 24 
  }, 
  userGroup: { 
    type: String, 
    enum: ['staff', 'intern'] 
  },
  deviceHash: { 
    type: String, 
    select: false 
  },

  checkInAt: Date, 
  checkOutAt: Date, 

  arrivalStatus: { 
    type: String, 
    enum: ['on_time', 'late'] 
  }, 
    status: { 
      type: String, 
      enum: ['on_time', 'late', 'incomplete', 'complete'], 
      default: 'incomplete' 
    },
}, { ...opts, timestamps: true }));
Attendance.schema.index({ user: 1, workDate: 1 }, { unique: true });
Attendance.schema.index({ workDate: 1, userGroup: 1 });
Attendance.schema.index({ deviceHash: 1, workDate: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { 
      deviceHash: { 
        $type: 'string' 
      } 
    } 
  });

export const AttendanceSession = model('AttendanceSession', new Schema({
  tokenHash: { 
    type: String, 
    required: true 
  }, 
  direction: { 
    type: String, 
    enum: ['check_in', 'check_out'], 
    required: true 
  },
  stationLocation: { 
    latitude: { 
      type: Number, 
      required: true 
    }, 
    longitude: { 
      type: Number, 
      required: true 
    }, accuracy: { 
      type: Number, 
      required: true 
    } 
  },
  expiresAt: { 
    type: Date, 
    required: true, 
    index: { expires: 0 } 
  }, 
  createdBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  }, 
  active: { 
    type: Boolean,
    default: true 
  },
}, opts));

export const Task = model('Task', new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 }, description: { type: String, required: true, trim: true, maxlength: 2000 },
  dueDate: { type: Date, required: true }, assignees: [{ type: Schema.Types.ObjectId, ref: 'User' }], assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['todo', 'in_progress', 'in_review', 'done'], default: 'todo', index: true }, progressNote: { type: String, maxlength: 2000 }, submittedAt: Date,
  reviewFeedback: { type: String, maxlength: 2000 }, reviewedAt: Date,
}, opts));

const reportVersion = new Schema({ activities: String, results: String, challenges: String, submittedAt: Date, feedback: String, decision: String, reviewedAt: Date }, { _id: false });
export const DailyReport = model('DailyReport', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, workDate: { type: String, required: true },
  activities: { type: String, required: true, maxlength: 4000 }, results: { type: String, maxlength: 2000 }, challenges: { type: String, maxlength: 1000 },
  reviewStatus: { type: String, enum: ['pending', 'approved', 'revision_requested'], default: 'pending', index: true },
  feedback: { type: String, maxlength: 2000 }, submittedAt: { type: Date, default: Date.now }, reviewedAt: Date, versions: [reportVersion],
}, opts));
DailyReport.schema.index({ user: 1, workDate: 1 }, { unique: true });

export const Activity = model('Activity', new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, action: { type: String, required: true, maxlength: 80 },
  entityType: { type: String, maxlength: 40 }, entityId: { type: String, maxlength: 40 }, summary: { type: String, maxlength: 240 }, visibility: { type: String, enum: ['workspace', 'private', 'management'], default: 'workspace' },
}, opts));

export const AuditLog = model('AuditLog', new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', required: true }, action: { type: String, required: true, maxlength: 80 },
  entityType: { type: String, maxlength: 40 }, entityId: { type: String, maxlength: 40 }, reason: { type: String, maxlength: 500 },
  ip: { type: String, maxlength: 64 },
}, { ...opts, strict: true }));
