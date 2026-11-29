import { Timestamp } from "firebase/firestore";


export type CustomerStatus =
  | "active"
  | "suspended"
  | "deleted";


export type AuthProvider =
  | "phone"
  | "google"
  | "apple";



export interface Customer {

  id: string;


  businessId: string;


  firstName: string;


  lastName?: string | null;


  authProvider: AuthProvider;



  /*
   * Google:
   * user@gmail.com
   *
   * Apple:
   * relay email
   *
   * Phone:
   * null
   */
  email?: string | null;



  /*
   * Phone:
   * +919876543210
   *
   * Google/Apple:
   * usually null
   */
  phone?: string | null;



  dateOfBirth?: string | null;


  profileImageUrl?: string | null;



  marketingConsent: boolean;


  pushNotificationsEnabled: boolean;



  status: CustomerStatus;



  createdAt?: Timestamp;


  updatedAt?: Timestamp;

}