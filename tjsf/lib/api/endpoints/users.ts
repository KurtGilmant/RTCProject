import { apiClient } from '@/lib/api/client';
import {User, StoredUserStatus} from '@/types';

export const getMe = async()=>{
    return apiClient.get<User>('/me');
}

export const updateMyStatus = async(status: StoredUserStatus)=>{
    return apiClient.patch<User>('/me', { status });
}
