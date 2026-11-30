import { Schema, model } from 'mongoose';

const updateLogSchema = new Schema(
    {
        resourceType: {
            type: String,
            enum: ['DASHBOARD', 'RAW_DATA'],
            required: true
        },
        resourceId: {
            type: Schema.Types.ObjectId,
            required: true
        },
        resourceName: {
            type: String,
            required: true,
            trim: true
        },
        action: {
            type: String,
            enum: ['CREATE', 'UPDATE', 'DELETE'],
            required: true
        },
        changedFields: [
            {
                type: String,
                trim: true
            }
        ],
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        versionKey: false,
        timestamps: { createdAt: true, updatedAt: false }
    }
);

updateLogSchema.index({ createdAt: -1 });
updateLogSchema.index({ resourceType: 1, createdAt: -1 });

export default model('UpdateLog', updateLogSchema);
