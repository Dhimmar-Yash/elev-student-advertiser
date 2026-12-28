import { useEffect } from "react";

type ApiResponse<T> = {
  data?: T;
};

export function useApiFetch<T>(
  apiCall: () => Promise<ApiResponse<T>> | undefined,
  setData: (data: T) => void,
  setLoading?: (value: boolean) => void,
  deps: ReadonlyArray<unknown> = []
) {
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading?.(true);
        const res = await apiCall();

        if (res?.data && isMounted) {
          setData(res.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading?.(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
