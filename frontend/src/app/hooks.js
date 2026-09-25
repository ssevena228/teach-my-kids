import { useDispatch, useSelector } from "react-redux";

// Keep components independent from react-redux's concrete hook imports.
export const useAppDispatch = useDispatch;
export const useAppSelector = useSelector;
