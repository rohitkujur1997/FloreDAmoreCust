import { Redirect } from "expo-router";
// Keep old links valid without exposing unavailable SMS sign-in on Spark.
export default function PhoneScreen() { return <Redirect href="/(auth)/login" />; }
