// Phase 3 endpoints: /me/mastery, /me/mastery/history, /recommendations and its click.
// (Lesson locking and the post-quiz outcome are not endpoints: lessons/attempts controllers call
// modules/adaptive/gating.service.ts and services/attempt-outcome.ts directly.)
import type { Request, Response } from "express";
import { getLearnerMastery, getMasteryHistory } from "./bkt.service.ts";
import { getLatestRecommendations, markRecommendationClicked } from "./recommender.service.ts";

const getMyMastery = async (req: Request, res: Response) => {
  const mastery = await getLearnerMastery(req.user!.userId);
  return res.status(200).json({ mastery, message: "Your skill mastery" });
};

const getMyMasteryHistory = async (req: Request, res: Response) => {
  const { skillId }: { skillId?: number } = req.value!.query ?? {};
  const history = await getMasteryHistory(req.user!.userId, skillId);
  return res.status(200).json({ history, message: "Your mastery history" });
};

const getRecommendations = async (req: Request, res: Response) => {
  const recommendations = await getLatestRecommendations(req.user!.userId);
  return res.status(200).json({ recommendations, message: "Recommendations" });
};

const clickRecommendation = async (req: Request, res: Response) => {
  await markRecommendationClicked(req.value!.params!.recommendationId, req.user!.userId);
  return res.status(200).json({ message: "Recommendation click recorded" });
};

export default { getMyMastery, getMyMasteryHistory, getRecommendations, clickRecommendation };
