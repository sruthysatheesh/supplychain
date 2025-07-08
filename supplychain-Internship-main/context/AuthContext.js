// context/AuthContext.js
"use client";

import { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // Add a loading state

    // This effect runs when the component mounts.
    // It checks if the user is already logged in (e.g., after a page refresh).
    useEffect(() => {
        const fetchUser = async () => {
            try {
                // The 'me' endpoint uses the cookie to identify the user
                const res = await fetch('/api/auth/me');
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                } else {
                    setUser(null);
                }
            } catch (error) {
                console.error("Failed to fetch user", error);
                setUser(null);
            } finally {
                setLoading(false); // Done loading
            }
        };

        fetchUser();
    }, []); // The empty dependency array ensures this runs only once on mount

    const value = { user, setUser, loading };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// A custom hook to easily access the context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};