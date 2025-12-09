"use client"
import React, { useEffect } from 'react'

const FirebaseFCMRegister = () => {
    useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/firebase-messaging-sw.js')
        .then((registration) => {
          console.log('FCM SW registered:', registration);
        })
        .catch(console.error);
    }
  }, []);
    
  return null
}

export default FirebaseFCMRegister
