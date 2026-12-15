import { createFileRoute, redirect } from "@tanstack/react-router";
import { parseProgramId } from "../../../lib/service.ts";

// 番組詳細は ?program= のパネルへ移った。古い URL (/program/<channelType>/<programId>) は
// 番組表のパネルへ寄せる。?d= は引き継がない。
export const Route = createFileRoute("/program/$channelType/$programId")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/program/$channelType",
      params: { channelType: params.channelType },
      search: { program: parseProgramId(params.programId) },
    });
  },
});
