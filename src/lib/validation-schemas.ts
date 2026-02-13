import { z } from 'zod';

// Common validation patterns
const emailSchema = z.string()
  .trim()
  .email('Please enter a valid email address')
  .max(255, 'Email must be less than 255 characters');

const phoneSchema = z.string()
  .trim()
  .regex(/^[\+]?[1-9][\d\s\-\(\)]{7,15}$/, 'Please enter a valid phone number')
  .optional()
  .or(z.literal(''));

const urlSchema = z.string()
  .trim()
  .url('Please enter a valid URL')
  .optional()
  .or(z.literal(''));

const requiredStringSchema = (fieldName: string, maxLength = 255) => 
  z.string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} must be less than ${maxLength} characters`);

const optionalStringSchema = (maxLength = 255) => 
  z.string()
    .trim()
    .max(maxLength, `Field must be less than ${maxLength} characters`)
    .optional()
    .or(z.literal(''));

// Authentication schemas
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must be less than 100 characters'),
  companyName: requiredStringSchema('Company name', 100),
  contactPerson: requiredStringSchema('Contact person', 100)
});

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

// Company Profile & Legal schema
export const companyProfileLegalSchema = z.object({
  companyName: requiredStringSchema('Company name', 100),
  registrationNumber: requiredStringSchema('Registration number', 50),
  businessAddress: requiredStringSchema('Business address', 500),
  city: requiredStringSchema('City', 100),
  country: requiredStringSchema('Country', 100),
  phoneNumber: phoneSchema.refine(val => val && val.length > 0, {
    message: 'Phone number is required'
  }),
  email: emailSchema,
  website: urlSchema.refine(val => val && val.length > 0, {
    message: 'Website is required'
  }),
  industry: requiredStringSchema('Industry', 100)
});

// Financial & Tax Details schema
export const financialTaxDetailsSchema = z.object({
  taxId: optionalStringSchema(50),
  bankInfo: optionalStringSchema(100)
});

// Agreements & Pricing schema
export const agreementsPricingSchema = z.object({
  deliveryTerms: optionalStringSchema(100)
});

// Admin search schema
export const adminSearchSchema = z.object({
  searchTerm: z.string().trim().max(100, 'Search term must be less than 100 characters')
});

export type SignInData = z.infer<typeof signInSchema>;
export type SignUpData = z.infer<typeof signUpSchema>;
export type AdminLoginData = z.infer<typeof adminLoginSchema>;
export type CompanyProfileLegalData = z.infer<typeof companyProfileLegalSchema>;
export type FinancialTaxDetailsData = z.infer<typeof financialTaxDetailsSchema>;
export type AgreementsPricingData = z.infer<typeof agreementsPricingSchema>;
export type AdminSearchData = z.infer<typeof adminSearchSchema>;

// Staff member schema
export const staffMemberSchema = z.object({
  firstName: requiredStringSchema('First name', 100),
  lastName: requiredStringSchema('Last name', 100),
  email: emailSchema,
  role: z.enum(['full_access', 'maintainer'], {
    required_error: 'Role is required'
  })
});

export type StaffMemberData = z.infer<typeof staffMemberSchema>;

// Storage vendor schema
export const storageVendorSchema = z.object({
  name: requiredStringSchema('Name', 100),
  address: requiredStringSchema('Address', 500),
  contact_number: phoneSchema.refine(val => val && val.length > 0, {
    message: 'Contact number is required'
  }),
  email: emailSchema,
  facility_lead: requiredStringSchema('Facility Lead', 100)
});

export type StorageVendorData = z.infer<typeof storageVendorSchema>;