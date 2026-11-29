import {
    User,
} from "firebase/auth";

import {
    getCustomer,
} from "@/src/features/customers/customer.service";


export async function hasCustomerProfile(
  user: User
) {

  const customer =
    await getCustomer(
      user.uid
    );


  return customer !== null;
}