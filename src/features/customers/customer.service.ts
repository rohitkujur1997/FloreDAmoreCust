import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";


import {
  COLLECTIONS,
} from "@/src/constants/collections";


import {
  APP_CONFIG,
} from "@/src/constants/config";


import {
  db,
} from "@/src/firebase/firestore";


import type {
  AuthProvider,
  Customer,
} from "./customer.types";



/*
 * =====================================================
 * GET CUSTOMER
 * =====================================================
 */

export async function getCustomer(
  uid: string
): Promise<Customer | null> {


  const ref =
    doc(
      db,
      COLLECTIONS.CUSTOMERS,
      uid
    );


  const snap =
    await getDoc(ref);



  if (!snap.exists()) {

    return null;

  }



  return {

    id: snap.id,

    ...(snap.data() as Omit<Customer, "id">),

  };

}






/*
 * =====================================================
 * CUSTOMER LISTENER
 * =====================================================
 */

export function subscribeToCustomer(
  uid: string,
  onValue: (
    customer: Customer | null
  ) => void,
  onError?: (error: Error) => void
) {


  return onSnapshot(

    doc(
      db,
      COLLECTIONS.CUSTOMERS,
      uid
    ),


    (snap) => {


      if (!snap.exists()) {

        onValue(null);

        return;

      }



      onValue({

        id: snap.id,

        ...(snap.data() as Omit<Customer, "id">),

      });


    },
    onError
  );

}







/*
 * =====================================================
 * CREATE CUSTOMER PROFILE
 *
 * Used after:
 *
 * Google Login
 * Apple Login
 * Phone Login
 *
 * =====================================================
 */

export async function createCustomerProfile(

input: {

  uid: string;


  firstName: string;


  lastName?: string | null;


  email?: string | null;


  phone?: string | null;


  dateOfBirth?: string | null;


  authProvider: AuthProvider;


  marketingConsent: boolean;

}

) {


  const ref =
    doc(
      db,
      COLLECTIONS.CUSTOMERS,
      input.uid
    );



  /*
   * Do not recreate existing customers.
   */
  const existing =
    await getDoc(ref);



  if (existing.exists()) {

    return;

  }



  await setDoc(

    ref,

    {


      businessId:
        APP_CONFIG.businessId,



      firstName:
        input.firstName.trim(),



      lastName:

        input.lastName
          ?
          input.lastName.trim()
          :
          null,



      email:

        input.email
          ?
          input.email
              .trim()
              .toLowerCase()
          :
          null,



      phone:

        input.phone
          ?
          input.phone.trim()
          :
          null,



      authProvider:
        input.authProvider,



      dateOfBirth:

        input.dateOfBirth
          ??
          null,



      marketingConsent:
        input.marketingConsent,



      pushNotificationsEnabled:
        false,



      status:
        "active",



      createdAt:
        serverTimestamp(),



      updatedAt:
        serverTimestamp(),


    }

  );

}








/*
 * =====================================================
 * UPDATE CUSTOMER PROFILE
 * =====================================================
 */

export async function updateCustomerProfile(

  uid: string,


  input: Partial<

    Pick<

      Customer,


      | "firstName"

      | "lastName"

      | "phone"

      | "dateOfBirth"

      | "marketingConsent"

      | "pushNotificationsEnabled"

      | "profileImageUrl"


    >

  >

) {


  await updateDoc(

    doc(

      db,

      COLLECTIONS.CUSTOMERS,

      uid

    ),


    {


      ...input,


      updatedAt:
        serverTimestamp(),


    }

  );

}