import apiClient from "./apiClient";

const RESOURCE = "/orders/";

// The client sends product and quantity only. The total is the server's job.
export const createOrder = async (items) => {
  const payload = {
    items: items.map((line) => ({
      product_id: line.product.id,
      quantity: line.quantity,
    })),
  };
  const { data } = await apiClient.post(RESOURCE, payload);
  return data;
};

export const listMyOrders = async () => {
  const { data } = await apiClient.get(RESOURCE);
  return data;
};
