import { readCache } from "@/src/cache/read-cache";
import {
  createContext,
  useContext,
  PropsWithChildren,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  onAuthStateChanged,
  User,
} from "firebase/auth";

import {
  auth,
} from "@/src/firebase/auth";


interface AuthContextType {

  user: User | null;

  isInitializing: boolean;

}


export const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined
  );



export function AuthProvider({
  children,
}: PropsWithChildren) {
  const previousUid = useRef<string | null | undefined>(undefined);


  const [
    user,
    setUser
  ] =
  useState<User | null>(null);



  const [
    isInitializing,
    setIsInitializing
  ] =
  useState(true);



  useEffect(() => {

    const unsubscribe =
      onAuthStateChanged(
        auth,
        (firebaseUser)=>{

          const uid = firebaseUser?.uid ?? null;
          if (previousUid.current !== undefined && previousUid.current !== uid) void readCache.clear().catch(() => undefined);
          previousUid.current = uid;
          setUser(firebaseUser);

          setIsInitializing(false);

        }
      );


    return unsubscribe;


  }, []);



  return (

    <AuthContext.Provider
      value={{
        user,
        isInitializing,
      }}
    >

      {children}

    </AuthContext.Provider>

  );

}



export function useAuthContext(){

  const context =
    useContext(AuthContext);


  if(!context){

    throw new Error(
      "useAuthContext must be used inside AuthProvider"
    );

  }


  return context;

}