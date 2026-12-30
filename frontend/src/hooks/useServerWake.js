import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

/**
 * A free server sleeps when nobody uses it and needs up to a minute to start.
 * This wakes it as soon as the page opens, and returns true while the visitor would have to wait.
 */
export const useServerWake = () => {
    const [isWaking, setIsWaking] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setIsWaking(true), 2500);
        const finish = () => {
            clearTimeout(timer);
            setIsWaking(false);
        };
        axiosClient.get('/health').then(finish, finish);
        return () => clearTimeout(timer);
    }, []);
    return isWaking;
};
