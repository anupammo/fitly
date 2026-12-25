import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import FoodSearch from "@/components/FoodSearch";
import { FOODS } from "@/data/foods";

const TITLE = "Calories in Indian Food — Calorie Chart";
const DESCRIPTION = `Calories, protein, carbs and fat in ${FOODS.length}+ Indian foods per serving: roti, rice, dal, idli, dosa, paneer, biryani, sweets and more.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "calories") }),
  alternates: { canonical: "/calories" },
};

export default function CaloriesPage() {
  return (
    <>
      <h1>Calories in Indian food</h1>
      <p className="lead">
        Calories and nutrition for {FOODS.length} everyday Indian foods, per typical home serving (katori, piece or plate).
      </p>
      <FoodSearch />
    </>
  );
}
