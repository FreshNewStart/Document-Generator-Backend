import mongoose from "mongoose";

/**
 * Cost Breakdown Schema
 */
const costItemSchema = new mongoose.Schema(
  {
    item: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      default: 1
    },
    unitPrice: {
      type: Number,
      default: 0
    },
    cost: {
      type: Number,
      required: true
    }
  },
  { _id: false }
);

/**
 * Main Quote Schema
 */
const quoteSchema = new mongoose.Schema(
  {
    /* -------------------
       Client Information
    ------------------- */
    clientName: {
      type: String,
      required: true,
      trim: true
    },

    attention: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"]
    },

    date: {
      type: Date,
      default: Date.now
    },

    subject: {
      type: String,
      required: true,
      trim: true
    },

    /* -------------------
       Content (AI enhanced)
    ------------------- */
    scopeOfWorks: {
      original: {
        type: String,
        required: true
      },
      enhanced: {
        type: String,
        required: true
      }
    },

    remarks: {
      original: {
        type: String,
        required: true
      },
      enhanced: {
        type: String,
        required: true
      }
    },

    /* -------------------
       Commercial Details
    ------------------- */
    durationDays: {
      type: Number,
      required: true,
      min: 1
    },

    costBreakdown: {
      type: [costItemSchema],
      required: true,
      validate: v => v.length > 0
    },

    subtotal: {
      type: Number,
      required: true
    },

    grandTotalWithGST: {
      type: Number,
      required: true
    },
    
    quoteNumber: {
      type: String,
      unique: true
    },
    
    status: {
      type: String,
      enum: ["Approved", "Not Approved"],
      default: "Not Approved"
    }

    /* -------------------
       System Metadata
       - createdAt & updatedAt handled by timestamps
    ------------------- */
  },
  {
    versionKey: false,
    timestamps: true // ✅ automatically adds createdAt & updatedAt
  }
);

export default mongoose.model("Quote", quoteSchema);
