// The adaptive part of IELTStudy, as the learner sees it: skill mastery (BKT), recommendations,
// goal progress, and which lessons of a course are unlocked. All read-only except the click log.
import type { Request, Response } from "express";
import { findVisibleCourse } from "../courses/courses.service.ts";
import { getLearnerMastery, getMasteryHistory } from "./bkt.service.ts";
import { computeCourseLessonGates, getLearnerGoalAndProgress } from "./gating.service.ts";
import { getLatestRecommendations, markRecommendationClicked } from "./recommender.service.ts";

// GET /me/mastery: one row per skill (the radar chart)
const getMyMastery = async (req: Request, res: Response) => {
  const mastery = await getLearnerMastery(req.user!.userId);
  return res.status(200).json({ mastery, message: "Your skill mastery" });
};

// GET /me/mastery/history: how each skill moved, attempt by attempt
const getMyMasteryHistory = async (req: Request, res: Response) => {
  const { skillId }: { skillId?: number } = req.value!.query ?? {};
  const history = await getMasteryHistory(req.user!.userId, skillId);
  return res.status(200).json({ history, message: "Your mastery history" });
};

// GET /recommendations: up to three lessons for my weak skills
const getRecommendations = async (req: Request, res: Response) => {
  const recommendations = await getLatestRecommendations(req.user!.userId);
  return res.status(200).json({ recommendations, message: "Recommendations" });
};

// POST /recommendations/:id/click: logged for the Precision@3 / MRR evaluation
const clickRecommendation = async (req: Request, res: Response) => {
  await markRecommendationClicked(req.value!.params!.recommendationId, req.user!.userId);
  return res.status(200).json({ message: "Recommendation click recorded" });
};

// GET /progress/me: goal readiness, plus the first recommendation as the next best step
const getMyProgress = async (req: Request, res: Response) => {
  const [progress, recommendations] = await Promise.all([
    getLearnerGoalAndProgress(req.user!.userId),
    getLatestRecommendations(req.user!.userId),
  ]);
  return res.status(200).json({
    progress,
    nextBestStep: recommendations[0] ?? null,
    recommendations,
    message: "Learner goal and progress",
  });
};

// GET /courses/:courseId/gates: which lessons I have unlocked. Learners only see approved
// courses, so any other course is the same 404 as a missing one.
const getCourseGates = async (req: Request, res: Response) => {
  const course = await findVisibleCourse(req.value!.params!.courseId, req.user!);
  const gates = await computeCourseLessonGates(req.user!.userId, course.courseId);
  return res.status(200).json({
    courseId: course.courseId,
    gates: Array.from(gates.values()),
    message: "Course lesson gates",
  });
};

export default {
  getMyMastery,
  getMyMasteryHistory,
  getRecommendations,
  clickRecommendation,
  getMyProgress,
  getCourseGates,
};
