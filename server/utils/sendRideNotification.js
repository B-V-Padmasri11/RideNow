
import { getMessaging } from 'firebase-admin/messaging';
import firebaseAdmin from '../config/firebaseAdmin.js';
import User from '../models/User.js';

const messaging = getMessaging(firebaseAdmin);

export const sendRideNotification = async (
  drivers,
  ride,
  title,
  body,
  type
) => {
  try {
    const tokens = [
      ...new Set(
        drivers.flatMap((driver) => driver.fcmTokens || [])
      )
    ].filter(Boolean);

    if (!tokens.length) {
      return;
    }

    const message = {
      data: {
        title: String(title),
        body: String(body),
        type: String(type),
        rideId: String(ride._id)
      },
      tokens,
      android: {
        priority: 'high'
      },
      webpush: {
        headers: {
          Urgency: 'high',
          TTL: '3600'
        }
      }
    };

    const response = await messaging.sendEachForMulticast(message);

    const invalidTokens = [];

    response.responses.forEach((result, index) => {
      if (!result.success) {
        const errorCode = result.error?.code;

        if (
          errorCode === 'messaging/registration-token-not-registered' ||
          errorCode === 'messaging/invalid-registration-token'
        ) {
          invalidTokens.push(tokens[index]);
        }

        console.error(
          'Ride notification failed:',
          errorCode || result.error?.message
        );
      }
    });

    if (invalidTokens.length) {
      await User.updateMany(
        { fcmTokens: { $in: invalidTokens } },
        { $pull: { fcmTokens: { $in: invalidTokens } } }
      );
    }

    console.log(
      `Ride notifications sent: ${response.successCount}`
    );

  } catch (error) {
    console.error('Ride notification error:', error.message);
  }
};
