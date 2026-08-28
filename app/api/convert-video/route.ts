import { NextResponse } from "next/server";
import {
  access,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { constants } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getFfmpegPath() {
  // In Next.js/Turbopack kann der von ffmpeg-static exportierte
  // Pfad als "\\ROOT\\..." gebündelt werden und dadurch unter
  // Windows nicht mehr existieren.
  //
  // Wir verwenden deshalb bewusst den echten Projektpfad.
  const binaryName =
    process.platform === "win32"
      ? "ffmpeg.exe"
      : "ffmpeg";

  return join(
    process.cwd(),
    "node_modules",
    "ffmpeg-static",
    binaryName,
  );
}

async function ensureFfmpegExists(
  executable: string,
) {
  try {
    await access(
      executable,
      constants.X_OK,
    );
  } catch {
    throw new Error(
      `FFmpeg wurde nicht gefunden: ${executable}`,
    );
  }
}

function runFfmpeg(
  executable: string,
  args: string[],
) {
  return new Promise<void>(
    (resolve, reject) => {
      const process =
        spawn(
          executable,
          args,
          {
            windowsHide: true,
            shell: false,
          },
        );

      let stderr = "";

      process.stderr.on(
        "data",
        (chunk) => {
          stderr +=
            chunk.toString();

          // Fehlermeldung begrenzen.
          if (stderr.length > 12000) {
            stderr =
              stderr.slice(-12000);
          }
        },
      );

      process.on(
        "error",
        (error) => {
          reject(error);
        },
      );

      process.on(
        "close",
        (code) => {
          if (code === 0) {
            resolve();
            return;
          }

          reject(
            new Error(
              `FFmpeg wurde mit Code ${code} beendet.\n${stderr}`,
            ),
          );
        },
      );
    },
  );
}

export async function POST(
  request: Request,
) {
  const ffmpegPath =
    getFfmpegPath();

  try {
    await ensureFfmpegExists(
      ffmpegPath,
    );
  } catch (error) {
    console.error(
      "FFmpeg-Pfadfehler:",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "FFmpeg wurde nicht gefunden.",
      },
      {
        status: 500,
      },
    );
  }

  const formData =
    await request.formData();

  const video =
    formData.get("video");

  if (!(video instanceof File)) {
    return NextResponse.json(
      {
        error:
          "Es wurde keine WebM-Videodatei übertragen.",
      },
      {
        status: 400,
      },
    );
  }

  if (video.size < 1000) {
    return NextResponse.json(
      {
        error:
          `Die WebM-Datei ist zu klein (${video.size} Byte).`,
      },
      {
        status: 400,
      },
    );
  }

  const workDir =
    await mkdtemp(
      join(
        tmpdir(),
        "handball-kpi-video-",
      ),
    );

  const inputPath =
    join(
      workDir,
      "input.webm",
    );

  const outputPath =
    join(
      workDir,
      "output.mp4",
    );

  try {
    const inputBuffer =
      Buffer.from(
        await video.arrayBuffer(),
      );

    await writeFile(
      inputPath,
      inputBuffer,
    );

    console.info(
      "FFmpeg verwendet:",
      ffmpegPath,
    );

    await runFfmpeg(
      ffmpegPath,
      [
        "-y",
        "-i",
        inputPath,
        "-an",

        // Für WhatsApp/Handy ausreichend flüssig,
        // aber deutlich kleiner/schneller als 60 FPS.
        "-vf",
        "fps=30,scale='min(1280,iw)':-2",

        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",

        // Sehr hohe Geräte-/WhatsApp-Kompatibilität.
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",

        outputPath,
      ],
    );

    const mp4 =
      await readFile(
        outputPath,
      );

    if (mp4.length < 1000) {
      throw new Error(
        `FFmpeg hat nur ${mp4.length} Byte erzeugt.`,
      );
    }

    return new Response(
      new Uint8Array(mp4),
      {
        status: 200,
        headers: {
          "Content-Type":
            "video/mp4",
          "Content-Length":
            String(mp4.length),
          "Cache-Control":
            "no-store",
        },
      },
    );
  } catch (error) {
    console.error(
      "Server-MP4-Konvertierung fehlgeschlagen:",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unbekannter FFmpeg-Fehler.",
      },
      {
        status: 500,
      },
    );
  } finally {
    await rm(
      workDir,
      {
        recursive: true,
        force: true,
      },
    );
  }
}
