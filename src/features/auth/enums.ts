export enum PreValidationSignupStep {
  Email = 'Email',
  Password = 'Password',
  Birthday = 'Birthday',
  City = 'City',
  CGU = 'CGU',
  ConfirmationEmailSent = 'ConfirmationEmailSent',
}

const SignupStep = PreValidationSignupStep
export type SignupStep = (typeof SignupStep)[keyof typeof SignupStep]
