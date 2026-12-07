'use server';

import { revalidatePath } from 'next/cache';
import { serverMutation } from '../core/server';

export async function actionCreateOrder(payload) {
    try {
        const result = await serverMutation('/api/orders', payload, 'POST');
        revalidatePath('/dashboard/all-receipt');
        revalidatePath('/dashboard/customers');
        return result;
    } catch (error) {
        console.error('Failed to create order:', error);
        throw error;
    }
}

export async function actionAddPayment(orderId, payload) {
    try {
        const result = await serverMutation(`/api/orders/${orderId}/payments`, payload, 'POST');
        revalidatePath('/dashboard/all-receipt');
        return result;
    } catch (error) {
        console.error(`Failed to add payment to order ${orderId}:`, error);
        throw error;
    }
}
