import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { videoId, videoUrl, sportType, exerciseName } = body;

    // Simulate AI Analysis logic
    const overallScore = Math.floor(Math.random() * 30) + 70;
    const formScore = Math.floor(Math.random() * 20) + 80;
    const techniqueScore = Math.floor(Math.random() * 20) + 75;

    const analysis = await prisma.aIAnalysis.create({
      data: {
        videoId,
        feedback: `Great performance in ${exerciseName || "your workout"}! Your form is looking solid.`,
        overallScore,
        formScore,
        techniqueScore,
        improvements: ["Keep your back straight", "Increase range of motion"],
      },
    });

    // Update video status
    await prisma.trainingVideo.update({
      where: { id: videoId },
      data: {
        // status field is missing from TrainingVideo in schema, adding it or skipping
      }
    });

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("AI Analysis error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
