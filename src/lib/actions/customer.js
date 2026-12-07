'use server';

import { revalidatePath } from 'next/cache';
import { serverMutation } from '../core/server';

export async function actionUpdateCustomer(id, payload) {
    try {
        const result = await serverMutation(`/api/customers/${id}`, payload, 'PUT');
        revalidatePath('/dashboard/customers');
        return result;
    } catch (error) {
        console.error(`Failed to update customer ${id}:`, error);
        throw error;
    }
}
