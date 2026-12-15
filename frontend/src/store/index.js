import { configureStore } from "@reduxjs/toolkit";
import usersReducer from "./slices/usersSlice";
import authReducer, { forceLogout } from "./slices/authSlice";
import campaignsReducer from "./slices/campaignsSlice";
import donationsReducer from "./slices/donationsSlice";
import categoriesReducer from "./slices/categoriesSlice";
import tagsReducer from "./slices/tagsSlice";
import commentsReducer from "./slices/commentsSlice";
import ratingsReducer from "./slices/ratingsSlice";
import reportsReducer from "./slices/reportsSlice";
import latestCampaignsReducer from "./slices/latestCampaignsSlice";
import { registerAuthExpiredHandler } from "../api/client";

export const store = configureStore({
  reducer: {
    users: usersReducer,
    auth: authReducer,
    campaigns: campaignsReducer,
    donations: donationsReducer,
    categories: categoriesReducer,
    tags: tagsReducer,
    comments: commentsReducer,
    ratings: ratingsReducer,
    reports: reportsReducer,
    latestCampaigns: latestCampaignsReducer,
  },
});

registerAuthExpiredHandler(() => {
  store.dispatch(forceLogout());
});

export default store;
