import type { AccountTranslation } from './accountResources';

export const accountEn: AccountTranslation = {
  firstName: 'First name',
  lastName: 'Last name',
  phone: 'Phone',
  email: 'Email',
  save: 'Save changes',
  saving: 'Saving…',
  changePassword: 'Change password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  password: {
    title: 'New password',
    current: 'Current password',
    new: 'New password',
    confirm: 'Confirm new password',
    requirements: 'Your new password needs:',
    rules: {
      upper: 'Uppercase letter',
      lower: 'Lowercase letter',
      number: 'Number',
      special: 'Symbol',
      length: '8 to 100 characters',
    },
    submit: 'Update password',
    saving: 'Updating…',
  },
  crop: {
    title: 'Adjust photo',
    hint: 'Drag and zoom until your face fits the frame.',
    zoom: 'Zoom',
    cancel: 'Cancel',
    save: 'Save photo',
  },
  delete: {
    action: 'Delete account',
    title: 'Delete your account?',
    message: 'Deleting is permanent and cannot be undone.',
    partnerNote: 'Your registered businesses and events will also be deleted.',
    passwordLabel: 'To confirm, enter your password',
    confirm: 'Delete account',
    deleting: 'Deleting…',
    cancel: 'Keep account',
  },
  validation: {
    firstNameRequired: 'Enter your first name.',
    firstNameTooLong: 'First name can have up to 50 characters.',
    lastNameRequired: 'Enter your last name.',
    lastNameTooLong: 'Last name can have up to 50 characters.',
    phoneInvalid: 'Check the area code and phone number.',
    currentRequired: 'Enter your current password.',
    newRules:
      'The password needs 8 to 100 characters, with uppercase, lowercase, a number and a symbol.',
    confirmRequired: 'Confirm the new password.',
    mismatch: "The passwords don't match.",
    passwordRequired: 'Enter your password to confirm.',
  },
  feedback: {
    profileSaved: 'Details saved.',
    profileError: "Couldn't save. Please try again.",
    profileLoadError: "Couldn't load your details.",
    passwordSaved: 'Password updated.',
    passwordError: "Couldn't update the password. Please try again.",
    wrongPassword: 'Wrong password. Check it and try again.',
    googleCanceled: 'Canceled: confirm with your Google account to continue.',
    deleteError: "Couldn't delete the account. Check your connection and try again.",
    recentLogin: 'For your security, sign in again before deleting your account.',
    closureBookings:
      'Your account has active bookings as a partner. Cancel the time slots in the panel schedule and try again.',
    closureSessions:
      'Your account has upcoming event dates with tickets or courtesy tickets. Cancel or postpone them from the date sheet in the panel and try again.',
    closureDebts:
      'Your account has an unpaid penalty. Pay it in Earnings, in the partner panel, and try again.',
    closurePayouts:
      'Your account has payouts still to receive or held by a claim. Wait for the transfer and try again.',
    closureRefunds:
      'You have a refund on the way. Check the purchase in your profile and delete your account once the money arrives.',
    photoSaved: 'Photo updated.',
    photoError: "Couldn't use this photo. Try another one.",
  },
};
