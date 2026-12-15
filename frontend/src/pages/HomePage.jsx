import { useEffect } from "react";
import { useDispatch } from "react-redux";
import HeroSection from "../components/layout/HeroSection";
import TopicsSection from "../components/sections/TopicsSection";
import Slider from "../components/sections/Slider";
import LatestCampaigns from "../components/sections/LatestCampaigns";
import { fetchCampaigns } from "../store/slices/campaignsSlice";

export default function HomePage() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCampaigns());
  }, [dispatch]);

  return (
    <>
      <HeroSection />
      <Slider />
      <TopicsSection />
      <LatestCampaigns />
    </>
  );
}
