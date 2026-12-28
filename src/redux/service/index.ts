import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";


export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
  }),
  tagTypes: ['user', 'Brands', "media", "config", "category", "products", "product", "attributes", "orders","order", "setting", "sliders", "users", "faqs", "comments", "contacts","site-content","quote","expenses","reports","translations","coupons","questions","resellers"],
  endpoints: () => ({}),
});