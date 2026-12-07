import { clientFetch } from '../core/client';

export async function getAllOrders({ branchId = '', paymentStatus = '', search = '', page = 1, limit = 20 } = {}) {
    try {
        const params = new URLSearchParams();
        if (branchId) params.set('branchId', branchId);
        if (paymentStatus) params.set('paymentStatus', paymentStatus);
        if (search) params.set('search', search);
        params.set('page', String(page));
        params.set('limit', String(limit));
        return await clientFetch(`/api/orders?${params.toString()}`);
    } catch (error) {
        console.error('Failed to fetch orders:', error);
        return { success: false, data: [], pagination: null };
    }
}

export async function getOrderById(orderId) {
    try {
        return await clientFetch(`/api/orders/${orderId}`);
    } catch (error) {
        console.error(`Failed to fetch order ${orderId}:`, error);
        return { success: false, data: null };
    }
}
