import React, { createContext, useState, useEffect, useLayoutEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const AuthContext = createContext();

const getAuthFromLocalStorage = () => {
  try {
    const data = localStorage.getItem("auth");
    return data ? JSON.parse(data) : { user: null, token: "" };
  } catch (error) {
    console.error("Error parsing auth from localStorage:", error);
    return { user: null, token: "" };
  }
};

const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(getAuthFromLocalStorage());

  // A layout effect, so this is ready before any page sends its first request.
  useLayoutEffect(() => {
    const interceptor = axios.interceptors.response.use(null, (error) => {
      const usedToken = error.config?.headers?.Authorization;
      const isCurrentLogin = usedToken && usedToken === getAuthFromLocalStorage().token;
      const isAuthRequest = error.config?.url?.includes("/auth/");
      if (error.response?.status === 401 && isCurrentLogin && !isAuthRequest) {
        setAuth({ user: null, token: "" });
        toast.info("Your login has expired. Please log in again.", { toastId: "login-expired" });
      }
      return Promise.reject(error);
    });
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  useEffect(() => {
    if (auth.token) {      
      axios.defaults.headers.common["Authorization"] = auth.token
      localStorage.setItem("auth", JSON.stringify(auth));
    } else {
      delete axios.defaults.headers.common["Authorization"];
      localStorage.removeItem("auth");
    }
  }, [auth]);  

  const logout = () => {
    setAuth({ user: null, token: "" });
  };

  return (
    <AuthContext.Provider value={{ auth, setAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext, AuthProvider };
