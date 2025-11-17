import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

export const getCurrentSession = () => getServerSession(authOptions);

