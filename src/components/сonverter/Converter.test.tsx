import { screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeAll, afterEach, afterAll } from "vitest";
import App from "../app/App";
import { renderWithRedux } from "../../test/utils";
import { server } from "../../mocks/server";

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("Converter component", () => {
  it("При открытии видны заголовки и шесть валют в обоих блоках", async () => {
    renderWithRedux(<App />);
    expect(screen.getByText("Конвертер валют онлайн")).toBeInTheDocument();
    expect(screen.getByText("У меня есть")).toBeInTheDocument();
    expect(screen.getByText("Хочу приобрести")).toBeInTheDocument();
    const currencies = ["RUR", "USD", "EUR", "JPY", "KZT", "CAD"];
    for (const currency of currencies) {
      const items = await screen.findAllByText(currency);
      expect(items).toHaveLength(2);
    }
  });

  it("Показывает начальное значение 100 в левом инпуте и блокирует правый", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("USD");
    const leftInput = screen.getByDisplayValue("100");
    expect(leftInput).toBeInTheDocument();
    expect(leftInput).not.toBeDisabled();
    const rightInput = await screen.findByDisplayValue("1.07");
    expect(rightInput).toBeDisabled();
  });

  it("Выделяет активные валюты по умолчанию", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("USD");
    const converters = document.querySelectorAll(".converter");
    const activeLeft = converters[0].querySelector(".switcher__item.active");
    const activeRight = converters[1].querySelector(".switcher__item.active");
    expect(activeLeft).toHaveTextContent("RUR");
    expect(activeRight).toHaveTextContent("USD");
  });

  it("Если стереть значение в левом инпуте, правый очищается", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("USD");
    const inputs = document.querySelectorAll("input");
    fireEvent.change(inputs[0], { target: { value: "" } });
    expect(inputs[0]).toHaveValue(null);
    await waitFor(() => {
      expect(inputs[1]).toHaveValue(null);
    });
  });

  it("При изменении числа в левом инпуте занчение в правом пересчитывается", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("USD");
    const inputs = document.querySelectorAll("input");
    fireEvent.change(inputs[0], { target: { value: "500" } });
    expect(inputs[0]).toHaveValue(500);
    await waitFor(() => {
      expect(inputs[1]).toHaveValue(5.36);
    });
  });

  it("При выборе другой валюты в левом блоке пересчитывается сумма", async () => {
    renderWithRedux(<App />);
    const eurButtons = await screen.findAllByText("EUR");
    fireEvent.click(eurButtons[0]);
    expect(eurButtons[0]).toHaveClass("active");
    const inputs = document.querySelectorAll("input");
    await waitFor(() => {
      expect(inputs[1]).toHaveValue(532.78);
    });
  });

  it("При выборе одинаковых валют курс становится 1", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("EUR");
    const converters = document.querySelectorAll(".converter");
    const rightBlock = converters[1];
    const rightButtons = rightBlock.querySelectorAll(".switcher__item");
    const rightEurButton = rightButtons[2];
    fireEvent.click(rightEurButton);
    const inputs = document.querySelectorAll("input");
    await waitFor(() => {
      expect(inputs[1]).toHaveValue(500);
    });
    expect(screen.getAllByText("1 EUR = 1.00 EUR")).toHaveLength(2);
  });

  it("Меняет валюты местами при нажатии на кнопку реверса", async () => {
    renderWithRedux(<App />);
    await screen.findAllByText("USD");
    const converters = document.querySelectorAll(".converter");
    const leftBlock = converters[0];
    const rightBlock = converters[1];
    const rightButtons = rightBlock.querySelectorAll(".switcher__item");
    const rightUsdButton = rightButtons[1];
    fireEvent.click(rightUsdButton);
    const reverseButton = document.querySelector(".direction__reverse");
    fireEvent.click(reverseButton!);
    await waitFor(() => {
      const activeLeft = leftBlock.querySelector(".switcher__item.active");
      expect(activeLeft).toHaveTextContent("USD");
    });
  });

});