export const sendOtpSms = async (phone, otp) => {
  console.log('\n==============================');
  console.log(`[OTP] Phone: ${phone}`);
  console.log(`[OTP] Code : ${otp} (expires in 10 min)`);
  console.log('==============================\n');

  return { delivered: true, channel: 'console' };
};